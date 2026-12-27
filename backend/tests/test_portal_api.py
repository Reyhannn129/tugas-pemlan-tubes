from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from backend.data_access.database import get_db
from backend.main import app
from backend.models import Division, Event, Recruitment, RecruitmentDivision, UKM


def test_portal_snapshot_serializes_public_event_and_recruitment_data(db_session):
    ukm = UKM(name="UKM Portal Contract", description="Public description")
    db_session.add(ukm)
    db_session.flush()

    now = datetime.now(timezone.utc)
    event = Event(
        ukm_id=ukm.id,
        title="PostgreSQL Event",
        description="Event loaded from the database.",
        starts_at=now + timedelta(days=4),
        deadline=now + timedelta(days=2),
        quota=40,
        registered_count=7,
        status="published",
    )
    division_one = Division(ukm_id=ukm.id, name="Riset")
    division_two = Division(ukm_id=ukm.id, name="Produk")
    recruitment = Recruitment(
        ukm_id=ukm.id,
        title="PostgreSQL Recruitment",
        description="Recruitment loaded from the database.",
        deadline=now + timedelta(days=8),
        status="published",
    )
    db_session.add_all([event, division_one, division_two, recruitment])
    db_session.flush()
    db_session.add_all(
        [
            RecruitmentDivision(recruitment_id=recruitment.id, division_id=division_one.id, quota=5),
            RecruitmentDivision(recruitment_id=recruitment.id, division_id=division_two.id, quota=8),
        ]
    )
    db_session.commit()

    def override_db():
        yield db_session

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as client:
            response = client.get("/api/v1/portal")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    payload = response.json()
    assert payload["events"] == [
        {
            "id": str(event.id),
            "title": "PostgreSQL Event",
            "description": "Event loaded from the database.",
            "starts_at": event.starts_at.isoformat(),
            "deadline": event.deadline.isoformat(),
            "quota": 40,
            "registered_count": 7,
            "ukm_name": "UKM Portal Contract",
            "category": "Event",
        }
    ]
    assert payload["recruitments"] == [
        {
            "id": str(recruitment.id),
            "title": "PostgreSQL Recruitment",
            "description": "Recruitment loaded from the database.",
            "deadline": recruitment.deadline.isoformat(),
            "announced_at": None,
            "ukm_name": "UKM Portal Contract",
            "divisions": payload["recruitments"][0]["divisions"],
        }
    ]
    assert {
        (division["id"], division["name"], division["quota"])
        for division in payload["recruitments"][0]["divisions"]
    } == {
        (str(division_one.id), "Riset", 5),
        (str(division_two.id), "Produk", 8),
    }
