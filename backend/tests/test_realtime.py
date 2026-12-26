import json
from datetime import datetime, timedelta, timezone

from urllib.error import URLError

from backend.business_logic.services import RegistrationService
from backend.models import Event, UKM, User
from backend.realtime import DisabledQuotaPublisher, NodeQuotaPublisher


class FakeResponse:
    status = 202

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return False


def test_publisher_sends_internal_secret_and_public_payload():
    requests = []

    def opener(request, timeout):
        requests.append((request, timeout))
        return FakeResponse()

    publisher = NodeQuotaPublisher("http://localhost:3001", "test-secret", opener=opener)
    payload = {
        "resource_type": "event",
        "resource_id": "event-1",
        "remaining_quota": 42,
        "announced": True,
    }

    assert publisher.publish(payload) is True
    request, timeout = requests[0]
    assert request.get_header("X-internal-secret") == "test-secret"
    assert json.loads(request.data) == payload
    assert timeout == 2.0


def test_publisher_without_configuration_is_disabled(monkeypatch):
    monkeypatch.delenv("WEBSOCKET_INTERNAL_URL", raising=False)
    monkeypatch.delenv("SECRET_TOKEN", raising=False)

    publisher = NodeQuotaPublisher.from_env()

    assert isinstance(publisher, DisabledQuotaPublisher)
    assert publisher.publish({"resource_type": "event"}) is False


def test_publisher_failure_is_best_effort():
    def opener(_request, timeout):
        raise URLError("websocket server unavailable")

    publisher = NodeQuotaPublisher("http://localhost:3001", "test-secret", opener=opener)

    assert publisher.publish({"resource_type": "event"}) is False


def test_registration_publishes_remaining_event_quota_after_commit(db_session):
    user = User(name="Realtime Student", email="realtime@example.test", password_hash="hash", role="student")
    ukm = UKM(name="Realtime UKM")
    db_session.add_all([user, ukm])
    db_session.flush()
    event = Event(
        ukm_id=ukm.id,
        title="Realtime Event",
        starts_at=datetime.now(timezone.utc) + timedelta(days=2),
        deadline=datetime.now(timezone.utc) + timedelta(days=1),
        quota=2,
    )
    db_session.add(event)
    db_session.commit()

    class FakePublisher:
        def __init__(self):
            self.payloads = []

        def publish(self, payload):
            self.payloads.append(payload)
            return True

    publisher = FakePublisher()
    registration = RegistrationService(db_session, quota_publisher=publisher).register_event(user.id, event.id)

    assert registration.status == "registered"
    assert publisher.payloads == [{
        "resource_type": "event",
        "resource_id": str(event.id),
        "remaining_quota": 1,
        "announced": True,
    }]
