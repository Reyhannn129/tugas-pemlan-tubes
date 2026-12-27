from __future__ import annotations

import json
import os
from collections.abc import Callable
from typing import Any, Protocol
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


class QuotaPublisher(Protocol):
    def publish(self, payload: dict[str, Any]) -> bool: ...

class NotificationPublisher(Protocol):
    def publish(self, payload: dict[str, Any]) -> bool: ...


class NodeNotificationPublisher:
    def __init__(self, base_url: str, secret: str, timeout: float = 2.0, opener: Callable[..., Any] = urlopen) -> None:
        self.endpoint = f"{base_url.rstrip('/')}/internal/notification"
        self.secret = secret
        self.timeout = timeout
        self.opener = opener

    @classmethod
    def from_env(cls) -> "NodeNotificationPublisher | DisabledNotificationPublisher":
        base_url = os.getenv("WEBSOCKET_INTERNAL_URL", "").strip()
        secret = os.getenv("SECRET_TOKEN", "").strip()
        if not base_url or not secret:
            return DisabledNotificationPublisher()
        return cls(base_url, secret)

    def publish(self, payload: dict[str, Any]) -> bool:
        request = Request(self.endpoint, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json", "X-Internal-Secret": self.secret}, method="POST")
        try:
            with self.opener(request, timeout=self.timeout) as response:
                return 200 <= response.status < 300
        except (HTTPError, URLError, TimeoutError, OSError):
            return False


class DisabledNotificationPublisher:
    def publish(self, payload: dict[str, Any]) -> bool:
        return False


class NodeQuotaPublisher:
    def __init__(
        self,
        base_url: str,
        secret: str,
        timeout: float = 2.0,
        opener: Callable[..., Any] = urlopen,
    ) -> None:
        self.endpoint = f"{base_url.rstrip('/')}/internal/quota-update"
        self.secret = secret
        self.timeout = timeout
        self.opener = opener

    @classmethod
    def from_env(cls) -> "NodeQuotaPublisher | DisabledQuotaPublisher":
        base_url = os.getenv("WEBSOCKET_INTERNAL_URL", "").strip()
        secret = os.getenv("SECRET_TOKEN", "").strip()
        if not base_url or not secret:
            return DisabledQuotaPublisher()
        return cls(base_url=base_url, secret=secret)

    def publish(self, payload: dict[str, Any]) -> bool:
        body = json.dumps(payload).encode("utf-8")
        request = Request(
            self.endpoint,
            data=body,
            headers={
                "Content-Type": "application/json",
                "X-Internal-Secret": self.secret,
            },
            method="POST",
        )
        try:
            with self.opener(request, timeout=self.timeout) as response:
                return 200 <= response.status < 300
        except (HTTPError, URLError, TimeoutError, OSError):
            return False


class DisabledQuotaPublisher:
    def publish(self, payload: dict[str, Any]) -> bool:
        return False
