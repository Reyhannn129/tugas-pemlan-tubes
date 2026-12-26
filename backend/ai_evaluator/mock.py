from __future__ import annotations

from backend.ai_evaluator.contracts import ApplicationLike, GradingSummary, IAIEvaluator


def local_grading(application: ApplicationLike, division_name: str, prefix: str = "") -> GradingSummary:
    motivation = (application.motivation or "").strip()
    completeness = 0.5 if len(motivation) >= 20 else 0.2
    relevance = 0.5 if division_name.strip().lower() in motivation.lower() else 0.2
    score = round(completeness + relevance, 3)
    if score >= 0.9:
        grade = "A"
    elif score >= 0.7:
        grade = "B"
    elif score >= 0.4:
        grade = "C"
    else:
        grade = "D"
    notes = f"{prefix}Kelengkapan motivasi: {completeness:.1f}; kecocokan divisi: {relevance:.1f}."
    return GradingSummary(grade=grade, similarity_score=score, notes=notes)


class MockAIEvaluator(IAIEvaluator):
    def evaluate(self, application: ApplicationLike, division_name: str) -> GradingSummary:
        return local_grading(application, division_name, prefix="Mock evaluator. ")
