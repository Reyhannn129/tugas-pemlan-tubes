from datetime import datetime, timezone
from uuid import uuid4

from backend.models import Application, ApplicationDocument, Division, Notification, Recruitment, RecruitmentDivision, UKM, User


def test_document_and_notification_rows_persist(db_session):
    user = User(name="Student", email="student@example.com", password_hash="hash", role="student")
    ukm = UKM(name="Tech UKM")
    division = Division(ukm=ukm, name="Product")
    recruitment = Recruitment(ukm=ukm, title="Open Recruitment", deadline=datetime.now(timezone.utc))
    recruitment_division = RecruitmentDivision(recruitment=recruitment, division=division, quota=10)
    application = Application(
        user=user,
        recruitment_division=recruitment_division,
        recruitment_id=recruitment.id,
        division_id=division.id,
        motivation="Motivasi yang cukup panjang untuk pengujian.",
    )
    db_session.add(application)
    db_session.flush()

    notification = Notification(
        user_id=user.id,
        type="application_status",
        title="Status berubah",
        message="Lamaran Anda sedang ditinjau.",
        resource_type="application",
        resource_id=application.id,
    )
    document = ApplicationDocument(
        application_id=application.id,
        object_key="applications/example/document.pdf",
        original_filename="document.pdf",
        content_type="application/pdf",
        size_bytes=1024,
        uploaded_by=user.id,
    )
    db_session.add_all([notification, document])
    db_session.commit()

    assert db_session.get(Notification, notification.id).read_at is None
    assert db_session.get(ApplicationDocument, document.id).object_key.endswith("document.pdf")
