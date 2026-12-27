from backend.audit_log.tracker import LogEntry, MemoryLogTracker


def test_tracker_aggregates_success_and_failure_requests():
    tracker = MemoryLogTracker()
    tracker.record_log(LogEntry("127.0.0.1", "/health", 200))
    tracker.record_log(LogEntry("127.0.0.1", "/missing", 404))
    tracker.record_log(LogEntry("203.0.113.5", "/broken", 500))

    assert tracker.total_requests == 3
    assert tracker.get_frequency_by_status()[200] == 1
    assert tracker.get_frequency_by_status()[404] == 1
    assert tracker.get_frequency_by_status()[500] == 1
    assert tracker.endpoints_by_status[404] == ["/missing"]
    assert tracker.unique_ips == {"127.0.0.1", "203.0.113.5"}

def test_snapshot_uses_string_status_keys():
    from backend.audit_log.tracker import MemoryLogTracker
    from backend.schemas.api import AuditDashboardResponse

    snapshot = MemoryLogTracker().snapshot()

    AuditDashboardResponse.model_validate(snapshot)
    assert snapshot["frequency_by_status"] == {"200": 0, "404": 0, "500": 0}
