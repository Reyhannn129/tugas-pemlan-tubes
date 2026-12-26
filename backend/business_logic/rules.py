from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timezone

from backend.business_logic.exceptions import DeadlinePassedError, DuplicateRegistrationError, QuotaFullError


def as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


class IApplicationRule(ABC):
    @abstractmethod
    def validate_deadline(self, deadline: datetime) -> None: ...

    @abstractmethod
    def validate_duplicate(self, existing: object | None) -> None: ...

    @abstractmethod
    def validate_quota(self, used: int, quota: int) -> None: ...


class RegistrationRule(IApplicationRule):
    def validate_deadline(self, deadline: datetime) -> None:
        if as_utc(deadline) <= datetime.now(timezone.utc):
            raise DeadlinePassedError("Registration deadline has passed")

    def validate_duplicate(self, existing: object | None) -> None:
        if existing is not None and getattr(existing, "status", None) == "registered":
            raise DuplicateRegistrationError("Registration already exists")

    def validate_quota(self, used: int, quota: int) -> None:
        if used >= quota:
            raise QuotaFullError("Event quota is full")
