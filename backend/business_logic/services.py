from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.business_logic.exceptions import (
    AuthorizationError,
    DeadlinePassedError,
    DuplicateRegistrationError,
    InvalidStatusTransitionError,
    QuotaFullError,
    ResourceNotFoundError,
)
from backend.business_logic.rules import RegistrationRule, as_utc
from backend.data_access.repositories import (
    ApplicationRepository,
    EventRepository,
    RegistrationRepository,
    RecruitmentRepository,
    UKMRepository,
)
from backend.models import Application, EventRegistration, RecruitmentDivision
from backend.notification_service import NotificationService
from backend.realtime.publisher import NodeQuotaPublisher, QuotaPublisher


class RegistrationService:
    def __init__(self, db: Session, quota_publisher: QuotaPublisher | None = None) -> None:
        self.db = db
        self.events = EventRepository(db)
        self.registrations = RegistrationRepository(db)
        self.rules = RegistrationRule()
        self.quota_publisher = quota_publisher or NodeQuotaPublisher.from_env()
    def register_event(self, user_id: UUID, event_id: UUID, details: dict[str, str] | None = None) -> EventRegistration:
        event = self.events.get(event_id)
        if event is None or event.deleted_at is not None:
            raise ResourceNotFoundError("Event not found")
        existing = self.registrations.get_for_user_event(user_id, event_id)
        if existing is not None and existing.status == "registered":
            raise DuplicateRegistrationError("Registration already exists")
        self.rules.validate_deadline(event.deadline)
        if existing is None:
            self.rules.validate_quota(event.registered_count, event.quota)
            registration = EventRegistration(user_id=user_id, event_id=event_id, **(details or {}))
            event.registered_count += 1
            self.registrations.add(registration)
        else:
            existing.phone = (details or {}).get("phone", existing.phone)
            existing.faculty = (details or {}).get("faculty", existing.faculty)
            existing.motivation = (details or {}).get("motivation", existing.motivation)
            existing.status = "registered"
            existing.cancelled_at = None
            event.registered_count += 1
            registration = existing
        self.db.commit()
        self.db.refresh(registration)
        self._publish_event_quota(event)
        return registration

    def _publish_event_quota(self, event) -> None:
        self.quota_publisher.publish(
            {
                "resource_type": "event",
                "resource_id": str(event.id),
                "remaining_quota": max(event.quota - event.registered_count, 0),
                "announced": True,
            }
        )

    def cancel_event(self, user_id: UUID, event_id: UUID) -> EventRegistration:
        registration = self.registrations.get_for_user_event(user_id, event_id)
        if registration is None or registration.status != "registered":
            raise ResourceNotFoundError("Registration not found")
        event = self.events.get(event_id)
        registration.status = "cancelled"
        registration.cancelled_at = datetime.now(timezone.utc)
        event.registered_count = max(0, event.registered_count - 1)
        self.db.commit()
        self._publish_event_quota(event)
        return registration


class ApplicationService:
    VALID_TRANSITIONS = {
        "berkas": {"wawancara", "ditolak"},
        "wawancara": {"diterima", "ditolak"},
        "diterima": set(),
        "ditolak": set(),
    }

    def __init__(self, db: Session) -> None:
        self.db = db
        self.recruitments = RecruitmentRepository(db)
        self.applications = ApplicationRepository(db)

    def submit_application(
        self, user_id: UUID, recruitment_id: UUID, division_id: UUID, motivation: str
    ) -> Application:
        recruitment = self.recruitments.get(recruitment_id)
        if recruitment is None or recruitment.deleted_at is not None:
            raise ResourceNotFoundError("Recruitment not found")
        if as_utc(recruitment.deadline) <= datetime.now(timezone.utc):
            raise DeadlinePassedError("Recruitment deadline has passed")
        if self.applications.get_for_user_recruitment(user_id, recruitment_id) is not None:
            raise DuplicateRegistrationError("Application already exists")
        if self.recruitments.get_division(recruitment_id, division_id) is None:
            raise ResourceNotFoundError("Recruitment division not found")
        application = Application(
            user_id=user_id,
            recruitment_id=recruitment_id,
            division_id=division_id,
            motivation=motivation,
        )
        self.applications.add(application)
        self.db.commit()
        self.db.refresh(application)
        return application

    def update_status(self, application_id: UUID, status: str) -> Application:
        application = self.applications.get(application_id)
        if application is None:
            raise ResourceNotFoundError("Application not found")
        if status not in self.VALID_TRANSITIONS.get(application.status, set()):
            raise InvalidStatusTransitionError("Invalid application status transition")
        if status == "diterima":
            division = self.db.execute(
                select(RecruitmentDivision)
                .where(
                    RecruitmentDivision.recruitment_id == application.recruitment_id,
                    RecruitmentDivision.division_id == application.division_id,
                )
                .with_for_update()
            ).scalar_one_or_none()
            if division is None:
                raise ResourceNotFoundError("Recruitment division not found")
            if division.accepted_count >= division.quota:
                raise QuotaFullError("Recruitment division quota is full")
        application.status = status
        NotificationService(self.db).create(
            application.user_id,
            "application_status",
            "Status lamaran berubah",
            f"Status lamaran Anda berubah menjadi {status}.",
            "application",
            application.id,
        )
        self.db.commit()
        self.db.refresh(application)
        return application


class UKMAccessService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.ukms = UKMRepository(db)

    def assert_member(self, user_id: UUID, ukm_id: UUID) -> None:
        from backend.models import UKMMember

        member = self.db.get(UKMMember, (user_id, ukm_id))
        if member is None or member.deleted_at is not None:
            raise AuthorizationError("User is not an active UKM member")
