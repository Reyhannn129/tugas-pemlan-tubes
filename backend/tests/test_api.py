from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from backend.auth.security import hash_password
from backend.data_access.database import get_db
from backend.main import app
from backend.models import UKM, User


@pytest.fixture
def api_client(db_session):
    def override_db():
        yield db_session

    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


def create_admin(db_session):
    admin = User(
        name="Admin",
        email="admin@example.test",
        password_hash=hash_password("admin-password"),
        role="admin",
    )
    ukm = UKM(name="UKM API Test", description="For API tests")
    db_session.add_all([admin, ukm])
    db_session.commit()
    return admin, ukm


def login(client, email, password):
    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_docs_and_health_are_available(api_client):
    assert api_client.get("/health").json() == {"status": "ok"}
    assert api_client.get("/docs").status_code == 200
    assert api_client.get("/openapi.json").status_code == 200

def test_login_accepts_mixed_case_email(api_client):
    registered = api_client.post(
        "/api/v1/auth/register",
        json={"name": "Case Student", "email": "case@example.test", "password": "student-password"},
    )
    assert registered.status_code == 201

    response = api_client.post(
        "/api/v1/auth/login",
        json={"email": "Case@Example.Test", "password": "student-password"},
    )

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"

def test_auth_validation_and_role_protection(api_client, db_session):
    invalid = api_client.post(
        "/api/v1/auth/register",
        json={"name": "", "email": "bad", "password": "short"},
    )
    assert invalid.status_code == 422

    registered = api_client.post(
        "/api/v1/auth/register",
        json={"name": "Student", "email": "student@example.test", "password": "student-password"},
    )
    assert registered.status_code == 201
    student_headers = login(api_client, "student@example.test", "student-password")

    _, ukm = create_admin(db_session)
    forbidden = api_client.post(
        "/api/v1/events",
        headers=student_headers,
        json={
            "ukm_id": str(ukm.id),
            "title": "Student cannot create",
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
            "deadline": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
            "quota": 1,
        },
    )
    assert forbidden.status_code == 403


def test_event_registration_duplicate_cancel_and_reactivate(api_client, db_session):
    _, ukm = create_admin(db_session)
    admin_headers = login(api_client, "admin@example.test", "admin-password")
    registered = api_client.post(
        "/api/v1/auth/register",
        json={"name": "Student", "email": "event-student@example.test", "password": "student-password"},
    )
    assert registered.status_code == 201
    student_headers = login(api_client, "event-student@example.test", "student-password")

    event_response = api_client.post(
        "/api/v1/events",
        headers=admin_headers,
        json={
            "ukm_id": str(ukm.id),
            "title": "API Event",
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
            "deadline": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
            "quota": 1,
        },
    )
    assert event_response.status_code == 201
    event_id = event_response.json()["id"]

    first = api_client.post(
        f"/api/v1/events/{event_id}/registrations",
        headers=student_headers,
        json={
            "phone": "+6281234567890",
            "faculty": "Fakultas Ilmu Komputer",
            "motivation": "Ingin belajar dan berkontribusi dalam event ini.",
        },
    )
    assert first.status_code == 201
    assert first.json()["registration_token"]
    assert first.json()["phone"] == "+6281234567890"
    assert first.json()["faculty"] == "Fakultas Ilmu Komputer"
    assert first.json()["motivation"] == "Ingin belajar dan berkontribusi dalam event ini."

    invalid = api_client.post(
        f"/api/v1/events/{event_id}/registrations",
        headers=student_headers,
        json={"phone": "", "faculty": "", "motivation": "pendek"},
    )
    assert invalid.status_code == 422
    duplicate = api_client.post(
        f"/api/v1/events/{event_id}/registrations",
        headers=student_headers,
        json={
            "phone": "+6281234567890",
            "faculty": "Fakultas Ilmu Komputer",
            "motivation": "Ingin belajar dan berkontribusi dalam event ini.",
        },
    )
    assert duplicate.status_code == 409

    cancelled = api_client.delete(f"/api/v1/events/{event_id}/registrations/me", headers=student_headers)
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    reactivated = api_client.post(
        f"/api/v1/events/{event_id}/registrations",
        headers=student_headers,
        json={
            "phone": "+6281234567890",
            "faculty": "Fakultas Ilmu Komputer",
            "motivation": "Ingin belajar dan berkontribusi dalam event ini.",
        },
    )
    assert reactivated.status_code == 201
    assert reactivated.json()["status"] == "registered"


def test_ukm_admin_can_list_only_assigned_ukm(api_client, db_session):
    from backend.models import UKMMember

    manager = User(
        name="UKM Manager",
        email="manager@example.test",
        password_hash=hash_password("manager-password"),
        role="ukm_admin",
    )
    assigned = UKM(name="Assigned UKM", description="Assigned")
    other = UKM(name="Other UKM", description="Other")
    db_session.add_all([manager, assigned, other])
    db_session.commit()
    db_session.add(UKMMember(user_id=manager.id, ukm_id=assigned.id))
    db_session.commit()

    response = api_client.get("/api/v1/ukm/mine", headers=login(api_client, manager.email, "manager-password"))

    assert response.status_code == 200
    assert [item["name"] for item in response.json()] == ["Assigned UKM"]

def test_ukm_admin_creates_published_event_by_default(api_client, db_session):
    from backend.models import UKMMember

    manager = User(
        name="Event Manager",
        email="event-manager@example.test",
        password_hash=hash_password("manager-password"),
        role="ukm_admin",
    )
    ukm = UKM(name="Event Manager UKM", description="For event publishing")
    db_session.add_all([manager, ukm])
    db_session.commit()
    db_session.add(UKMMember(user_id=manager.id, ukm_id=ukm.id))
    db_session.commit()

    response = api_client.post(
        "/api/v1/events",
        headers=login(api_client, manager.email, "manager-password"),
        json={
            "ukm_id": str(ukm.id),
            "title": "Published event",
            "starts_at": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
            "deadline": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
            "quota": 10,
        },
    )

    assert response.status_code == 201
    assert response.json()["status"] == "published"

def test_document_upload_endpoint_is_removed(api_client, db_session):
    from fastapi.routing import APIRoute
    from backend.api.routes import router

    assert not any(isinstance(route, APIRoute) and route.path == "/api/v1/applications/{application_id}/documents" for route in router.routes)
