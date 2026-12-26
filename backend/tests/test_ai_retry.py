import json
from datetime import datetime, timezone

import pytest
from pydantic import ValidationError

from backend.ai_evaluator import FallbackEvaluator, GradingSummary, MockAIEvaluator
from backend.ai_evaluator.service import EvaluationService
from backend.retry_fallback import InvalidEvaluatorOutput, JsonAttemptLogger, RetryEvaluator, RetryableEvaluatorError
from backend.models import Application, Division, Recruitment, RecruitmentDivision, UKM, User


class SampleApplication:
    def __init__(self, motivation: str) -> None:
        self.motivation = motivation


def test_mock_evaluator_scores_completeness_and_division_match():
    result = MockAIEvaluator().evaluate(
        SampleApplication("Saya tertarik pada Riset dan ingin membuat kontribusi nyata."),
        "Riset",
    )

    assert result.grade == "A"
    assert result.similarity_score == 1.0
    assert "Kelengkapan" in result.notes


def test_fallback_evaluator_marks_fallback():
    result = FallbackEvaluator().evaluate(SampleApplication("Motivasi singkat"), "Riset")

    assert result.grade in {"C", "D"}
    assert "fallback" in result.notes


def test_invalid_grading_summary_is_rejected():
    with pytest.raises(ValidationError):
        GradingSummary(grade="E", similarity_score=1.2, notes="invalid")


def test_retry_succeeds_directly(tmp_path):
    log_path = tmp_path / "ai.jsonl"
    result = RetryEvaluator(JsonAttemptLogger(log_path), sleep_fn=lambda _: None).run(
        lambda: {"grade": "A", "similarity_score": 0.9, "notes": "ok"},
        lambda: {"grade": "D", "similarity_score": 0.1, "notes": "fallback"},
    )

    assert result.is_fallback is False
    assert result.summary.grade == "A"
    records = [json.loads(line) for line in log_path.read_text().splitlines()]
    assert records == [{"timestamp": records[0]["timestamp"], "service": "ai-evaluator", "attempt": 0, "status": "success", "error": None, "fallback": False}]


def test_retry_fails_then_succeeds(tmp_path):
    attempts = []
    delays = []
    log_path = tmp_path / "ai.jsonl"

    def operation():
        attempts.append(1)
        if len(attempts) == 1:
            raise RetryableEvaluatorError("temporary timeout")
        return {"grade": "B", "similarity_score": 0.7, "notes": "retry success"}

    result = RetryEvaluator(JsonAttemptLogger(log_path), sleep_fn=delays.append).run(
        operation,
        lambda: {"grade": "D", "similarity_score": 0.1, "notes": "fallback"},
    )

    assert result.is_fallback is False
    assert result.summary.grade == "B"
    assert delays == [1]
    assert len(log_path.read_text().splitlines()) == 2


def test_retry_exhaustion_uses_fallback(tmp_path):
    delays = []
    log_path = tmp_path / "ai.jsonl"

    def operation():
        raise RetryableEvaluatorError("service unavailable")

    result = RetryEvaluator(JsonAttemptLogger(log_path), sleep_fn=delays.append).run(
        operation,
        lambda: {"grade": "C", "similarity_score": 0.4, "notes": "fallback: local"},
    )

    assert result.is_fallback is True
    assert result.summary.grade == "C"
    assert delays == [1, 2, 4]
    records = [json.loads(line) for line in log_path.read_text().splitlines()]
    assert len(records) == 5
    assert records[-1]["status"] == "fallback_success"
    assert records[-1]["fallback"] is True


def test_invalid_evaluator_output_is_not_retried(tmp_path):
    log_path = tmp_path / "ai.jsonl"
    with pytest.raises(InvalidEvaluatorOutput, match="Evaluator output is invalid"):
        RetryEvaluator(JsonAttemptLogger(log_path), sleep_fn=lambda _: None).run(
            lambda: {"grade": "E", "similarity_score": 2.0, "notes": "bad"},
            lambda: {"grade": "D", "similarity_score": 0.1, "notes": "fallback"},
        )
    assert len(log_path.read_text().splitlines()) == 1


def test_evaluation_service_persists_recommendation_without_decision_change(db_session, tmp_path):
    user = User(name="Student", email="ai@example.test", password_hash="hash", role="student")
    ukm = UKM(name="UKM AI Test")
    db_session.add_all([user, ukm])
    db_session.flush()
    division = Division(ukm_id=ukm.id, name="Riset")
    recruitment = Recruitment(title="Recruitment AI", ukm_id=ukm.id, deadline=datetime.now(timezone.utc))
    db_session.add_all([division, recruitment])
    db_session.flush()
    config = RecruitmentDivision(recruitment_id=recruitment.id, division_id=division.id, quota=1)
    application = Application(
        user_id=user.id,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Saya ingin berkontribusi di Riset.",
    )
    db_session.add_all([config, application])
    db_session.commit()

    service = EvaluationService(
        db_session,
        evaluator=MockAIEvaluator(),
        retry_runner=RetryEvaluator(JsonAttemptLogger(tmp_path / "ai.jsonl"), sleep_fn=lambda _: None),
    )
    evaluation = service.evaluate_application(application.id)

    assert evaluation.application_id == application.id
    assert evaluation.is_fallback is False
    assert db_session.get(Application, application.id).status == "berkas"
