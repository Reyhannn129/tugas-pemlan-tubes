from __future__ import annotations

from abc import ABC, abstractmethod
from collections import Counter, defaultdict, namedtuple

LogEntry = namedtuple("LogEntry", ["ip_address", "endpoint", "status_code"])


class ILogTracker(ABC):
    @abstractmethod
    def record_log(self, entry: LogEntry) -> None: ...

    @abstractmethod
    def get_frequency_by_status(self) -> Counter: ...


class MemoryLogTracker(ILogTracker):
    def __init__(self) -> None:
        self.status_frequency = Counter({200: 0, 404: 0, 500: 0})
        self.endpoints_by_status: defaultdict[int, list[str]] = defaultdict(list)
        self.unique_ips: set[str] = set()
        self.total_requests = 0

    def record_log(self, entry: LogEntry) -> None:
        self.total_requests += 1
        self.status_frequency[entry.status_code] += 1
        self.endpoints_by_status[entry.status_code].append(entry.endpoint)
        self.unique_ips.add(entry.ip_address)

    def get_frequency_by_status(self) -> Counter:
        return Counter(self.status_frequency)

    def snapshot(self) -> dict[str, object]:
        return {
            "total_requests": self.total_requests,
            "frequency_by_status": {str(status): count for status, count in self.status_frequency.items()},
            "endpoints_by_status": {
                str(status): list(endpoints)
                for status, endpoints in self.endpoints_by_status.items()
            },
            "unique_ip_count": len(self.unique_ips),
        }
