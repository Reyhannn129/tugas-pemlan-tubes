from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any, Protocol


class DataRepository(Protocol):
    def save(self, data: dict[str, Any]) -> None: ...

    def find(self, query: str) -> list[dict[str, Any]]: ...


class DataProcessor:
    def process(self, data: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [item for item in data if item]


class IReportGenerator(ABC):
    @abstractmethod
    def generate(self, data: list[dict[str, Any]]) -> dict[str, Any]: ...


class IDataExporter(ABC):
    @abstractmethod
    def export(self, report: dict[str, Any]) -> str: ...


class ReportGenerator(IReportGenerator):
    def __init__(self, processor: DataProcessor) -> None:
        self.processor = processor

    def generate(self, data: list[dict[str, Any]]) -> dict[str, Any]:
        processed = self.processor.process(data)
        return {"count": len(processed), "items": processed}


class DataExporter(IDataExporter):
    def export(self, report: dict[str, Any]) -> str:
        return str(report)


class INotifier(ABC):
    @abstractmethod
    def notify(self, message: str) -> str: ...


class InAppNotifier(INotifier):
    def notify(self, message: str) -> str:
        return f"in-app:{message}"


class EmailNotifier(INotifier):
    def notify(self, message: str) -> str:
        return f"email-simulated:{message}"


class WhatsAppNotifier(INotifier):
    def notify(self, message: str) -> str:
        return f"whatsapp-simulated:{message}"


class NotificationService:
    def send(self, notifier: INotifier, message: str) -> str:
        return notifier.notify(message)
