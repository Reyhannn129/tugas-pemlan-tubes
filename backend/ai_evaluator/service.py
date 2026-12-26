from __future__ import annotations

from uuid import UUID

from sqlalchemy.orm import Session

from backend.ai_evaluator.contracts import IAIEvaluator
from backend.ai_evaluator.fallback import FallbackEvaluator
from backend.ai_evaluator.mock import MockAIEvaluator
from backend.business_logic.exceptions import ResourceNotFoundError
from backend.models import Application, Division, Evaluation
from backend.retry_fallback import JsonAttemptLogger, RetryEvaluator


class EvaluationService:
    def __init__(
        self,
        db: Session,
        evaluator: IAIEvaluator | None = None,
        retry_runner: RetryEvaluator | None = None,
    ) -> None:
        self.db = db
        self.evaluator = evaluator or MockAIEvaluator()
        self.retry_runner = retry_runner or RetryEvaluator(JsonAttemptLogger())

    def evaluate_application(self, application_id: UUID) -> Evaluation:
        application = self.db.get(Application, application_id)
        if application is None:
            raise ResourceNotFoundError("Application not found")
        division = self.db.get(Division, application.division_id)
        if division is None:
            raise ResourceNotFoundError("Division not found")
        fallback = FallbackEvaluator()
        result = self.retry_runner.run(
            operation=lambda: self.evaluator.evaluate(application, division.name),
            fallback_operation=lambda: fallback.evaluate(application, division.name),
        )
        evaluation = Evaluation(
            application_id=application.id,
            grade=result.summary.grade,
            similarity_score=result.summary.similarity_score,
            notes=result.summary.notes,
            is_fallback=result.is_fallback,
        )
        self.db.add(evaluation)
        self.db.commit()
        self.db.refresh(evaluation)
        return evaluation
