from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.models import (
    Application,
    AuditLog,
    Event,
    EventRegistration,
    Recruitment,
    RecruitmentDivision,
    UKM,
    User,
)


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, user_id: UUID) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email))

    def list(self) -> list[User]:
        return list(self.db.scalars(select(User).order_by(User.created_at)))

    def add(self, user: User) -> User:
        self.db.add(user)
        self.db.flush()
        return user


class EventRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, event_id: UUID) -> Event | None:
        return self.db.get(Event, event_id)

    def list(self) -> list[Event]:
        return list(self.db.scalars(select(Event).where(Event.deleted_at.is_(None)).order_by(Event.title)))

    def add(self, event: Event) -> Event:
        self.db.add(event)
        self.db.flush()
        return event


class RegistrationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_for_user_event(self, user_id: UUID, event_id: UUID) -> EventRegistration | None:
        return self.db.scalar(
            select(EventRegistration).where(
                EventRegistration.user_id == user_id,
                EventRegistration.event_id == event_id,
            )
        )

    def add(self, registration: EventRegistration) -> EventRegistration:
        self.db.add(registration)
        self.db.flush()
        return registration


class RecruitmentRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, recruitment_id: UUID) -> Recruitment | None:
        return self.db.get(Recruitment, recruitment_id)

    def list(self) -> list[Recruitment]:
        return list(self.db.scalars(select(Recruitment).where(Recruitment.deleted_at.is_(None)).order_by(Recruitment.title)))

    def add(self, recruitment: Recruitment) -> Recruitment:
        self.db.add(recruitment)
        self.db.flush()
        return recruitment

    def get_division(self, recruitment_id: UUID, division_id: UUID) -> RecruitmentDivision | None:
        return self.db.get(RecruitmentDivision, (recruitment_id, division_id))


class ApplicationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, application_id: UUID) -> Application | None:
        return self.db.get(Application, application_id)

    def get_for_user_recruitment(self, user_id: UUID, recruitment_id: UUID) -> Application | None:
        return self.db.scalar(
            select(Application).where(
                Application.user_id == user_id,
                Application.recruitment_id == recruitment_id,
            )
        )

    def list_for_recruitment(self, recruitment_id: UUID) -> list[Application]:
        return list(self.db.scalars(select(Application).where(Application.recruitment_id == recruitment_id)))

    def list_for_user(self, user_id: UUID) -> list[Application]:
        return list(self.db.scalars(select(Application).where(Application.user_id == user_id)))

    def add(self, application: Application) -> Application:
        self.db.add(application)
        self.db.flush()
        return application


class UKMRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, ukm_id: UUID) -> UKM | None:
        return self.db.get(UKM, ukm_id)

    def list(self) -> list[UKM]:
        return list(self.db.scalars(select(UKM).where(UKM.deleted_at.is_(None)).order_by(UKM.name)))

    def add(self, ukm: UKM) -> UKM:
        self.db.add(ukm)
        self.db.flush()
        return ukm


class AuditLogRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def save(self, audit_log: AuditLog) -> None:
        self.db.add(audit_log)
        self.db.commit()
