from __future__ import annotations

from backend.ai_evaluator.contracts import ApplicationLike, GradingSummary, IAIEvaluator
from backend.ai_evaluator.mock import local_grading


class FallbackEvaluator(IAIEvaluator):
    def evaluate(self, application: ApplicationLike, division_name: str) -> GradingSummary:
        return local_grading(application, division_name, prefix="fallback: evaluasi lokal berbasis aturan. ")
