from backend import seed_demo
from backend.models import UKM, UKMMember, User


def test_seed_creates_ukm_admin_and_assigns_kreasi_digital(db_session, monkeypatch):
    monkeypatch.setattr(seed_demo, "SessionLocal", lambda: db_session)

    seed_demo.seed()

    manager = db_session.query(User).filter_by(email="pengurus@example.com").one()
    digital = db_session.query(UKM).filter_by(name="Kreasi Digital").one()

    assert manager.role == "ukm_admin"
    assert db_session.get(UKMMember, (manager.id, digital.id)) is not None
