from __future__ import annotations

from uuid import UUID

from sqlalchemy.orm import Session

from backend.models import Notification
from backend.realtime.publisher import NodeNotificationPublisher, NotificationPublisher


class NotificationService:
    def __init__(self, db: Session, publisher: NotificationPublisher | None = None) -> None:
        self.db = db
        self.publisher = publisher or NodeNotificationPublisher.from_env()

    def create(
        self,
        user_id: UUID,
        notification_type: str,
        title: str,
        message: str,
        resource_type: str | None = None,
        resource_id: UUID | None = None,
    ) -> Notification:
        notification = Notification(
            user_id=user_id,
            type=notification_type,
            title=title,
            message=message,
            resource_type=resource_type,
            resource_id=resource_id,
        )
        self.db.add(notification)

        self.db.flush()
        self.publisher.publish({
            "user_id": str(user_id),
            "type": notification_type,
            "title": title,
            "message": message,
            "resource_type": resource_type,
            "resource_id": str(resource_id) if resource_id else None,
        })
        return notification
