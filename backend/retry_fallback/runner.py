from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Callable, Any

from pydantic import ValidationError

from backend.ai_evaluator.contracts import GradingSummary
from backend.retry_fallback.logging import JsonAttemptLogger


class RetryableEvaluatorError(Exception):
    """An evaluator failure that may be retried."""


class InvalidEvaluatorOutput(Exception):
    """Evaluator returned data that violates GradingSummary."""


@dataclass(frozen=True)
class EvaluationResult:
    summary: GradingSummary
    is_fallback: bool


class RetryEvaluator:
    def __init__(
        self,
        logger: JsonAttemptLogger,
        sleep_fn: Callable[[float], None] = time.sleep,
        delays: tuple[float, float, float] = (1, 2, 4),
    ) -> None:
        self.logger = logger
        self.sleep_fn = sleep_fn
        self.delays = delays

    def run(
        self,
        operation: Callable[[], Any],
        fallback_operation: Callable[[], Any],
        service_name: str = "ai-evaluator",
    ) -> EvaluationResult:
        for attempt in range(len(self.delays) + 1):
            try:
                summary = GradingSummary.model_validate(operation())
            except RetryableEvaluatorError as exc:
                self.logger.log(
                    service=service_name,
                    attempt=attempt,
                    status="failed",
                    error=exc.__class__.__name__,
                    fallback=False,
                )
                if attempt == len(self.delays):
                    break
                self.sleep_fn(self.delays[attempt])
            except (ValidationError, TypeError, ValueError) as exc:
                self.logger.log(
                    service=service_name,
                    attempt=attempt,
                    status="invalid_output",
                    error=exc.__class__.__name__,
                    fallback=False,
                )
                raise InvalidEvaluatorOutput("Evaluator output is invalid") from exc
            except Exception as exc:
                self.logger.log(
                    service=service_name,
                    attempt=attempt,
                    status="failed_non_retryable",
                    error=exc.__class__.__name__,
                    fallback=False,
                )
                raise
            else:
                self.logger.log(
                    service=service_name,
                    attempt=attempt,
                    status="success",
                    error=None,
                    fallback=False,
                )
                return EvaluationResult(summary=summary, is_fallback=False)

        fallback_summary = GradingSummary.model_validate(fallback_operation())
        self.logger.log(
            service=service_name,
            attempt=len(self.delays) + 1,
            status="fallback_success",
            error="retry exhausted",
            fallback=True,
        )
        return EvaluationResult(summary=fallback_summary, is_fallback=True)
