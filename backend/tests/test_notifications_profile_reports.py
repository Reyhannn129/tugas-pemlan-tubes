from backend.models import User
from backend.notification_service import NotificationService


def test_notification_service_creates_unread_notification(db_session):
    user = User(name="Student", email="notify@example.com", password_hash="hash", role="student")
    db_session.add(user)
    db_session.commit()

    notification = NotificationService(db_session).create(
        user.id,
        "application_status",
        "Status berubah",
        "Lamaran diperbarui.",
    )

    assert notification.user_id == user.id
    assert notification.read_at is None


def test_notification_service_publishes_after_persist(db_session):
    user = User(name="Realtime Student", email="notify-publish@example.com", password_hash="hash", role="student")
    db_session.add(user)
    db_session.commit()

    class FakePublisher:
        def __init__(self):
            self.payloads = []

        def publish(self, payload):
            self.payloads.append(payload)
            return True

    publisher = FakePublisher()
    notification = NotificationService(db_session, publisher=publisher).create(user.id, "application_status", "Status", "Updated")
    assert publisher.payloads == [{
        "user_id": str(user.id),
        "type": "application_status",
        "title": "Status",
        "message": "Updated",
        "resource_type": None,
        "resource_id": None,
    }]
    assert notification.id is not None
