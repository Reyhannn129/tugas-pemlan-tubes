from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.audit_log import tracker
from backend.auth.security import create_access_token, hash_password, require_roles, verify_password
from backend.business_logic.exceptions import (
    AuthenticationError,
    DuplicateRegistrationError,
    ResourceNotFoundError,
)
from backend.business_logic.services import ApplicationService, RegistrationService, UKMAccessService
from backend.ai_evaluator.service import EvaluationService
from backend.ai_evaluator.mock import MockAIEvaluator
from backend.data_access.database import get_db
from backend.data_access.repositories import UKMRepository, UserRepository
from backend.models import (
    Application,
    Division,
    Event,
    EventRegistration,
    Recruitment,
    RecruitmentDivision,
    UKM,
    UKMMember,
    User,
)
from backend.schemas.api import (
    ApplicationCreate,
    ApplicationResponse,
    ApplicationStatusUpdate,
    AuditDashboardResponse,
    EvaluationResponse,
    DivisionCreate,
    DivisionResponse,
    EventCreate,
    EventResponse,
    RegistrationResponse,
    RecruitmentCreate,
    RecruitmentResponse,
    TokenResponse,
    UKMCreate,
    UKMResponse,
    UserLogin,
    UserRegister,
    UserResponse,
    UserUpdate,
)

router = APIRouter(prefix="/api/v1")


def require_ukm_access(db: Session, user: User, ukm_id: UUID) -> None:
    if user.role == "admin":
        return
    if user.role != "ukm_admin":
        from backend.business_logic.exceptions import AuthorizationError

        raise AuthorizationError("UKM staff role required")
    UKMAccessService(db).assert_member(user.id, ukm_id)


def visible_application(application: Application, recruitment: Recruitment, user: User) -> ApplicationResponse:
    visible_status = application.status
    if user.role == "student" and recruitment.announced_at is None and application.status in {"diterima", "ditolak"}:
        visible_status = "menunggu_pengumuman"
    return ApplicationResponse.model_validate(application).model_copy(update={"visible_status": visible_status})


@router.post("/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)) -> User:
    repo = UserRepository(db)
    if repo.get_by_email(payload.email) is not None:
        raise DuplicateRegistrationError("Email already registered")
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="student",
    )
    repo.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)) -> TokenResponse:
    user = UserRepository(db).get_by_email(payload.email)
    if user is None or user.deleted_at is not None or not verify_password(payload.password, user.password_hash):
        raise AuthenticationError("Invalid email or password")
    return TokenResponse(access_token=create_access_token(user.id, user.role))


@router.get("/events", response_model=list[EventResponse])
def list_events(db: Session = Depends(get_db)) -> list[Event]:
    return list(db.scalars(select(Event).where(Event.deleted_at.is_(None)).order_by(Event.title)))


@router.get("/events/{event_id}", response_model=EventResponse)
def get_event(event_id: UUID, db: Session = Depends(get_db)) -> Event:
    event = db.get(Event, event_id)
    if event is None or event.deleted_at is not None:
        raise ResourceNotFoundError("Event not found")
    return event


@router.post("/events", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Event:
    require_ukm_access(db, user, payload.ukm_id)
    event = Event(**payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.put("/events/{event_id}", response_model=EventResponse)
@router.patch("/events/{event_id}", response_model=EventResponse)
def update_event(
    event_id: UUID,
    payload: EventCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Event:
    event = db.get(Event, event_id)
    if event is None or event.deleted_at is not None:
        raise ResourceNotFoundError("Event not found")
    require_ukm_access(db, user, event.ukm_id)
    if payload.quota < event.registered_count:
        from backend.business_logic.exceptions import QuotaFullError

        raise QuotaFullError("Event quota cannot be lower than registrations")
    for key, value in payload.model_dump().items():
        if key != "ukm_id":
            setattr(event, key, value)
    db.commit()
    db.refresh(event)
    return event


@router.delete("/events/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Response:
    event = db.get(Event, event_id)
    if event is None or event.deleted_at is not None:
        raise ResourceNotFoundError("Event not found")
    require_ukm_access(db, user, event.ukm_id)
    event.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/events/{event_id}/registrations", response_model=RegistrationResponse, status_code=status.HTTP_201_CREATED)
def register_event(event_id: UUID, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))) -> EventRegistration:
    return RegistrationService(db).register_event(user.id, event_id)


@router.delete("/events/{event_id}/registrations/me", response_model=RegistrationResponse)
def cancel_registration(event_id: UUID, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))) -> EventRegistration:
    return RegistrationService(db).cancel_event(user.id, event_id)


@router.get("/events/{event_id}/registrations/me", response_model=RegistrationResponse)
def get_registration(event_id: UUID, db: Session = Depends(get_db), user: User = Depends(require_roles("student"))) -> EventRegistration:
    registration = db.scalar(
        select(EventRegistration).where(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == user.id,
        )
    )
    if registration is None:
        raise ResourceNotFoundError("Registration not found")
    return registration


@router.get("/recruitments", response_model=list[RecruitmentResponse])
def list_recruitments(db: Session = Depends(get_db)) -> list[Recruitment]:
    return list(db.scalars(select(Recruitment).where(Recruitment.deleted_at.is_(None)).order_by(Recruitment.title)))


@router.get("/recruitments/{recruitment_id}", response_model=RecruitmentResponse)
def get_recruitment(recruitment_id: UUID, db: Session = Depends(get_db)) -> Recruitment:
    recruitment = db.get(Recruitment, recruitment_id)
    if recruitment is None or recruitment.deleted_at is not None:
        raise ResourceNotFoundError("Recruitment not found")
    return recruitment


@router.post("/recruitments", response_model=RecruitmentResponse, status_code=status.HTTP_201_CREATED)
def create_recruitment(
    payload: RecruitmentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Recruitment:
    require_ukm_access(db, user, payload.ukm_id)
    recruitment = Recruitment(**payload.model_dump())
    db.add(recruitment)
    db.commit()
    db.refresh(recruitment)
    return recruitment


@router.patch("/recruitments/{recruitment_id}", response_model=RecruitmentResponse)
def update_recruitment(
    recruitment_id: UUID,
    payload: RecruitmentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Recruitment:
    recruitment = db.get(Recruitment, recruitment_id)
    if recruitment is None or recruitment.deleted_at is not None:
        raise ResourceNotFoundError("Recruitment not found")
    require_ukm_access(db, user, recruitment.ukm_id)
    for key, value in payload.model_dump().items():
        if key != "ukm_id":
            setattr(recruitment, key, value)
    db.commit()
    db.refresh(recruitment)
    return recruitment


@router.delete("/recruitments/{recruitment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recruitment(
    recruitment_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Response:
    recruitment = db.get(Recruitment, recruitment_id)
    if recruitment is None or recruitment.deleted_at is not None:
        raise ResourceNotFoundError("Recruitment not found")
    require_ukm_access(db, user, recruitment.ukm_id)
    recruitment.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/recruitments/{recruitment_id}/applications", response_model=ApplicationResponse, status_code=status.HTTP_201_CREATED)
def submit_application(
    recruitment_id: UUID,
    payload: ApplicationCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("student")),
) -> ApplicationResponse:
    application = ApplicationService(db).submit_application(user.id, recruitment_id, payload.division_id, payload.motivation)
    recruitment = db.get(Recruitment, recruitment_id)
    return visible_application(application, recruitment, user)


@router.get("/applications/me", response_model=list[ApplicationResponse])
def list_my_applications(db: Session = Depends(get_db), user: User = Depends(require_roles("student"))) -> list[ApplicationResponse]:
    applications = list(db.scalars(select(Application).where(Application.user_id == user.id)))
    return [visible_application(app, db.get(Recruitment, app.recruitment_id), user) for app in applications]


@router.get("/recruitments/{recruitment_id}/applications", response_model=list[ApplicationResponse])
def list_recruitment_applications(
    recruitment_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> list[ApplicationResponse]:
    recruitment = db.get(Recruitment, recruitment_id)
    if recruitment is None:
        raise ResourceNotFoundError("Recruitment not found")
    require_ukm_access(db, user, recruitment.ukm_id)
    applications = list(db.scalars(select(Application).where(Application.recruitment_id == recruitment_id)))
    return [visible_application(app, recruitment, user) for app in applications]


@router.patch("/applications/{application_id}/status", response_model=ApplicationResponse)
def update_application_status(
    application_id: UUID,
    payload: ApplicationStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> ApplicationResponse:
    application = db.get(Application, application_id)
    if application is None:
        raise ResourceNotFoundError("Application not found")
    recruitment = db.get(Recruitment, application.recruitment_id)
    require_ukm_access(db, user, recruitment.ukm_id)
    updated = ApplicationService(db).update_status(application_id, payload.status)
    return visible_application(updated, recruitment, user)

@router.post("/applications/{application_id}/evaluations", response_model=EvaluationResponse, status_code=status.HTTP_201_CREATED)
def evaluate_application(
    application_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> object:
    application = db.get(Application, application_id)
    if application is None:
        raise ResourceNotFoundError("Application not found")
    recruitment = db.get(Recruitment, application.recruitment_id)
    if recruitment is None:
        raise ResourceNotFoundError("Recruitment not found")
    require_ukm_access(db, user, recruitment.ukm_id)
    return EvaluationService(db, evaluator=MockAIEvaluator()).evaluate_application(application_id)
@router.post("/recruitments/{recruitment_id}/announce", response_model=RecruitmentResponse)
def announce_recruitment(
    recruitment_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Recruitment:
    recruitment = db.get(Recruitment, recruitment_id)
    if recruitment is None or recruitment.deleted_at is not None:
        raise ResourceNotFoundError("Recruitment not found")
    require_ukm_access(db, user, recruitment.ukm_id)
    recruitment.announced_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(recruitment)
    return recruitment


@router.put("/recruitments/{recruitment_id}/divisions/{division_id}")
def set_recruitment_division_quota(
    recruitment_id: UUID,
    division_id: UUID,
    quota: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> dict[str, int | str]:
    recruitment = db.get(Recruitment, recruitment_id)
    if recruitment is None:
        raise ResourceNotFoundError("Recruitment not found")
    require_ukm_access(db, user, recruitment.ukm_id)
    row = db.get(RecruitmentDivision, (recruitment_id, division_id))
    if row is None:
        row = RecruitmentDivision(recruitment_id=recruitment_id, division_id=division_id, quota=quota)
        db.add(row)
    elif quota < row.accepted_count:
        from backend.business_logic.exceptions import QuotaFullError

        raise QuotaFullError("Quota cannot be lower than accepted count")
    else:
        row.quota = quota
    db.commit()
    return {"recruitment_id": str(recruitment_id), "division_id": str(division_id), "quota": row.quota}


@router.get("/ukm", response_model=list[UKMResponse])
def list_ukm(db: Session = Depends(get_db)) -> list[UKM]:
    return UKMRepository(db).list()


@router.post("/ukm", response_model=UKMResponse, status_code=status.HTTP_201_CREATED)
def create_ukm(payload: UKMCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))) -> UKM:
    ukm = UKM(**payload.model_dump())
    db.add(ukm)
    db.commit()
    db.refresh(ukm)
    return ukm


@router.get("/ukm/{ukm_id}", response_model=UKMResponse)
def get_ukm(ukm_id: UUID, db: Session = Depends(get_db)) -> UKM:
    ukm = db.get(UKM, ukm_id)
    if ukm is None or ukm.deleted_at is not None:
        raise ResourceNotFoundError("UKM not found")
    return ukm


@router.patch("/ukm/{ukm_id}", response_model=UKMResponse)
def update_ukm(ukm_id: UUID, payload: UKMCreate, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))) -> UKM:
    ukm = db.get(UKM, ukm_id)
    if ukm is None or ukm.deleted_at is not None:
        raise ResourceNotFoundError("UKM not found")
    ukm.name = payload.name
    ukm.description = payload.description
    db.commit()
    db.refresh(ukm)
    return ukm


@router.delete("/ukm/{ukm_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_ukm(ukm_id: UUID, db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))) -> Response:
    ukm = db.get(UKM, ukm_id)
    if ukm is None or ukm.deleted_at is not None:
        raise ResourceNotFoundError("UKM not found")
    ukm.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/ukm/{ukm_id}/members", response_model=list[UserResponse])
def list_ukm_members(
    ukm_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> list[User]:
    require_ukm_access(db, user, ukm_id)
    return list(
        db.scalars(
            select(User)
            .join(UKMMember, UKMMember.user_id == User.id)
            .where(
                UKMMember.ukm_id == ukm_id,
                UKMMember.deleted_at.is_(None),
                User.deleted_at.is_(None),
            )
        )
    )


@router.post("/ukm/{ukm_id}/members", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def add_ukm_member(
    ukm_id: UUID,
    user_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
) -> User:
    if db.get(UKM, ukm_id) is None or db.get(User, user_id) is None:
        raise ResourceNotFoundError("UKM or user not found")
    member = db.get(UKMMember, (user_id, ukm_id))
    if member is None:
        member = UKMMember(user_id=user_id, ukm_id=ukm_id)
        db.add(member)
    else:
        member.deleted_at = None
    db.commit()
    return db.get(User, user_id)


@router.delete("/ukm/{ukm_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_ukm_member(
    ukm_id: UUID,
    user_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
) -> Response:
    member = db.get(UKMMember, (user_id, ukm_id))
    if member is None or member.deleted_at is not None:
        raise ResourceNotFoundError("UKM member not found")
    member.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/ukm/{ukm_id}/divisions", response_model=list[DivisionResponse])
def list_divisions(
    ukm_id: UUID,
    db: Session = Depends(get_db),
) -> list[Division]:
    return list(
        db.scalars(
            select(Division).where(
                Division.ukm_id == ukm_id,
                Division.deleted_at.is_(None),
            )
        )
    )


@router.post("/ukm/{ukm_id}/divisions", response_model=DivisionResponse, status_code=status.HTTP_201_CREATED)
def create_division(
    ukm_id: UUID,
    payload: DivisionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Division:
    require_ukm_access(db, user, ukm_id)
    if db.get(UKM, ukm_id) is None:
        raise ResourceNotFoundError("UKM not found")
    division = Division(ukm_id=ukm_id, name=payload.name)
    db.add(division)
    db.commit()
    db.refresh(division)
    return division


@router.patch("/divisions/{division_id}", response_model=DivisionResponse)
def update_division(
    division_id: UUID,
    payload: DivisionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Division:
    division = db.get(Division, division_id)
    if division is None or division.deleted_at is not None:
        raise ResourceNotFoundError("Division not found")
    require_ukm_access(db, user, division.ukm_id)
    division.name = payload.name
    db.commit()
    db.refresh(division)
    return division


@router.delete("/divisions/{division_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_division(
    division_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin", "ukm_admin")),
) -> Response:
    division = db.get(Division, division_id)
    if division is None or division.deleted_at is not None:
        raise ResourceNotFoundError("Division not found")
    require_ukm_access(db, user, division.ukm_id)
    division.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/users", response_model=list[UserResponse])
def list_users(db: Session = Depends(get_db), user: User = Depends(require_roles("admin"))) -> list[User]:
    return UserRepository(db).list()


@router.patch("/users/{user_id}", response_model=UserResponse)
def update_user(
    user_id: UUID,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
) -> User:
    target = db.get(User, user_id)
    if target is None or target.deleted_at is not None:
        raise ResourceNotFoundError("User not found")
    if payload.name is not None:
        target.name = payload.name
    if payload.role is not None:
        target.role = payload.role
    db.commit()
    db.refresh(target)
    return target


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("admin")),
) -> Response:
    target = db.get(User, user_id)
    if target is None or target.deleted_at is not None:
        raise ResourceNotFoundError("User not found")
    target.deleted_at = datetime.now(timezone.utc)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/dashboard", response_model=AuditDashboardResponse)
def dashboard(user: User = Depends(require_roles("admin"))) -> dict[str, object]:
    return tracker.snapshot()


@router.get("/audit-logs", response_model=AuditDashboardResponse)
def audit_logs(user: User = Depends(require_roles("admin"))) -> dict[str, object]:
    return tracker.snapshot()


@router.get("/reports")
def reports(user: User = Depends(require_roles("admin", "ukm_admin"))) -> dict[str, object]:
    return {"status": "ready", "message": "Report data is available through the dashboard aggregates."}
