from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Literal, Protocol

from pydantic import BaseModel, Field


class ApplicationLike(Protocol):
    motivation: str


class GradingSummary(BaseModel):
    grade: Literal["A", "B", "C", "D"]
    similarity_score: float = Field(ge=0.0, le=1.0)
    notes: str


class IAIEvaluator(ABC):
    @abstractmethod
    def evaluate(self, application: ApplicationLike, division_name: str) -> GradingSummary: ...
