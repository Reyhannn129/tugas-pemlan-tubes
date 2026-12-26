from __future__ import annotations

from collections.abc import Callable

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from backend.audit_log.tracker import LogEntry, MemoryLogTracker
from backend.data_access.database import SessionLocal
from backend.data_access.repositories import AuditLogRepository
from backend.models import AuditLog


class AuditLogMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, tracker: MemoryLogTracker) -> None:
        super().__init__(app)
        self.tracker = tracker

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        status_code = 500
        response: Response | None = None
        try:
            response = await call_next(request)
            status_code = response.status_code
            return response
        finally:
            ip_address = request.client.host if request.client else "unknown"
            entry = LogEntry(ip_address, request.url.path, status_code)
            self.tracker.record_log(entry)
            db = SessionLocal()
            try:
                AuditLogRepository(db).save(
                    AuditLog(
                        user_id=None,
                        ip_address=ip_address,
                        endpoint=request.url.path,
                        status_code=status_code,
                        method=request.method,
                    )
                )
            except Exception:
                db.rollback()
            finally:
                db.close()
