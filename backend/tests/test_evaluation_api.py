from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from backend.auth.security import hash_password
from backend.data_access.database import get_db
from backend.main import app
from backend.models import Application, Division, Recruitment, RecruitmentDivision, UKM, User


def test_evaluation_endpoint_returns_recommendation_without_accepting_application(db_session):
    admin = User(name="Admin", email="evaluation-admin@example.test", password_hash=hash_password("admin-password"), role="admin")
    student = User(name="Student", email="evaluation-student@example.test", password_hash="hash", role="student")
    ukm = UKM(name="UKM Evaluation API")
    db_session.add_all([admin, student, ukm])
    db_session.flush()
    division = Division(ukm_id=ukm.id, name="Riset")
    recruitment = Recruitment(
        ukm_id=ukm.id,
        title="Recruitment Evaluation API",
        deadline=datetime.now(timezone.utc) + timedelta(days=2),
    )
    db_session.add_all([division, recruitment])
    db_session.flush()
    db_session.add(
        RecruitmentDivision(recruitment_id=recruitment.id, division_id=division.id, quota=2)
    )
    application = Application(
        user_id=student.id,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Saya ingin berkontribusi di Riset.",
    )
    db_session.add(application)
    db_session.commit()

    def override_db():
        yield db_session

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as client:
            token = client.post(
                "/api/v1/auth/login",
                json={"email": "evaluation-admin@example.test", "password": "admin-password"},
            ).json()["access_token"]
            response = client.post(
                f"/api/v1/applications/{application.id}/evaluations",
                headers={"Authorization": f"Bearer {token}"},
            )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 201
    assert response.json()["is_fallback"] is False
    assert db_session.get(Application, application.id).status == "berkas"
