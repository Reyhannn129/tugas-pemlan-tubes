from backend.business_logic.solid import (
    DataExporter,
    DataProcessor,
    EmailNotifier,
    InAppNotifier,
    NotificationService,
    ReportGenerator,
    WhatsAppNotifier,
)


def test_all_notifiers_use_the_same_caller():
    service = NotificationService()
    notifiers = [InAppNotifier(), EmailNotifier(), WhatsAppNotifier()]

    results = [service.send(notifier, "status updated") for notifier in notifiers]

    assert results == [
        "in-app:status updated",
        "email-simulated:status updated",
        "whatsapp-simulated:status updated",
    ]


def test_reporter_and_exporter_are_separate_dependencies():
    report = ReportGenerator(DataProcessor()).generate([{"id": 1}, {}])
    exported = DataExporter().export(report)

    assert report == {"count": 1, "items": [{"id": 1}]}
    assert "count" in exported
