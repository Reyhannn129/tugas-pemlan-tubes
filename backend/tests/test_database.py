from datetime import datetime, timedelta, timezone
from decimal import Decimal
import uuid

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from backend.models import (
    Application,
    AuditLog,
    Division,
    Event,
    EventRegistration,
    Evaluation,
    Recruitment,
    RecruitmentDivision,
    UKM,
    User,
)


def future_time() -> datetime:
    return datetime.now(timezone.utc) + timedelta(days=7)


def create_core(db_session):
    user = User(name="Alya", email="alya@example.test", password_hash="hashed", role="student")
    ukm = UKM(name="UKM Teknologi", description="Komunitas teknologi")
    db_session.add_all([user, ukm])
    db_session.flush()

    division = Division(ukm_id=ukm.id, name="Riset")
    event = Event(
        ukm_id=ukm.id,
        title="Workshop API",
        starts_at=future_time(),
        deadline=future_time(),
        quota=2,
        registered_count=0,
    )
    recruitment = Recruitment(ukm_id=ukm.id, title="Open Recruitment", deadline=future_time())
    db_session.add_all([division, event, recruitment])
    db_session.flush()

    recruitment_division = RecruitmentDivision(
        recruitment_id=recruitment.id,
        division_id=division.id,
        quota=1,
        accepted_count=0,
    )
    db_session.add(recruitment_division)
    db_session.flush()
    return user, ukm, division, event, recruitment, recruitment_division


def test_create_read_update_delete_domain_records(db_session):
    user, ukm, division, event, recruitment, recruitment_division = create_core(db_session)
    registration = EventRegistration(user_id=user.id, event_id=event.id)
    application = Application(
        user_id=user.id,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Saya ingin belajar dan berkontribusi.",
    )
    db_session.add_all([registration, application])
    db_session.flush()

    evaluation = Evaluation(
        application_id=application.id,
        grade="A",
        similarity_score=Decimal("0.950"),
        notes="Lengkap",
    )
    audit_log = AuditLog(
        user_id=user.id,
        ip_address="127.0.0.1",
        endpoint="/events",
        status_code=200,
        method="GET",
        metadata_json={"source": "test"},
    )
    db_session.add_all([evaluation, audit_log])
    db_session.commit()

    loaded_event = db_session.scalar(select(Event).where(Event.id == event.id))
    assert loaded_event is not None
    loaded_event.title = "Workshop API Lanjutan"
    loaded_event.deleted_at = datetime.now(timezone.utc)
    db_session.commit()

    assert db_session.get(Event, event.id).title == "Workshop API Lanjutan"
    assert db_session.get(EventRegistration, registration.id).registration_token is not None
    assert db_session.get(Evaluation, evaluation.id).grade == "A"
    assert db_session.get(AuditLog, audit_log.id).metadata_json == {"source": "test"}

    db_session.delete(audit_log)
    db_session.commit()
    assert db_session.get(AuditLog, audit_log.id) is None
    assert recruitment_division.accepted_count == 0


def test_event_registration_has_uuid_token_and_is_unique(db_session):
    user, _, _, event, _, _ = create_core(db_session)
    registration = EventRegistration(user_id=user.id, event_id=event.id)
    db_session.add(registration)
    db_session.commit()

    assert isinstance(registration.registration_token, uuid.UUID)

    duplicate = EventRegistration(user_id=user.id, event_id=event.id)
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_application_is_unique_per_user_and_recruitment(db_session):
    user, _, division, _, recruitment, _ = create_core(db_session)
    application = Application(
        user_id=user.id,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Motivasi pertama",
    )
    db_session.add(application)
    db_session.commit()

    duplicate = Application(
        user_id=user.id,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Motivasi kedua",
    )
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_invalid_foreign_key_is_rejected(db_session):
    registration = EventRegistration(user_id=uuid.uuid4(), event_id=uuid.uuid4())
    db_session.add(registration)

    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_quota_and_domain_checks_are_enforced(db_session):
    _, ukm, division, _, recruitment, _ = create_core(db_session)
    invalid_event = Event(
        ukm_id=ukm.id,
        title="Overbooked",
        starts_at=future_time(),
        deadline=future_time(),
        quota=1,
        registered_count=2,
    )
    db_session.add(invalid_event)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    invalid_recruitment_division = RecruitmentDivision(
        recruitment_id=recruitment.id,
        division_id=division.id,
        quota=1,
        accepted_count=2,
    )
    db_session.add(invalid_recruitment_division)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_status_grade_and_similarity_checks_are_enforced(db_session):
    user, _, division, event, recruitment, _ = create_core(db_session)
    db_session.commit()
    invalid_registration = EventRegistration(user_id=user.id, event_id=event.id, status="pending")
    db_session.add(invalid_registration)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    application = Application(
        user_id=user.id,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Valid motivation",
    )
    db_session.add(application)
    db_session.flush()
    invalid_evaluation = Evaluation(
        application_id=application.id,
        grade="E",
        similarity_score=Decimal("1.500"),
    )
    db_session.add(invalid_evaluation)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_soft_delete_and_anonymous_audit_log(db_session):
    user, ukm, *_ = create_core(db_session)
    user.deleted_at = datetime.now(timezone.utc)
    ukm.deleted_at = datetime.now(timezone.utc)
    audit_log = AuditLog(
        user_id=None,
        ip_address="203.0.113.10",
        endpoint="/auth/login",
        status_code=404,
        method="POST",
    )
    db_session.add(audit_log)
    db_session.commit()

    assert db_session.get(User, user.id).deleted_at is not None
    assert db_session.get(UKM, ukm.id).deleted_at is not None
    assert db_session.get(AuditLog, audit_log.id).user_id is None
