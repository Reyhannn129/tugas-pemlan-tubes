from __future__ import annotations

from uuid import UUID, uuid4

from sqlalchemy.orm import Session

from backend.business_logic.exceptions import AuthorizationError, ResourceNotFoundError, SystemFailureError
from backend.models import Application, ApplicationDocument
from backend.storage import ObjectStorage


ALLOWED_DOCUMENT_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
MAX_DOCUMENT_SIZE = 10 * 1024 * 1024


class DocumentService:
    def __init__(self, db: Session, storage: ObjectStorage | None) -> None:
        self.db = db
        self.storage = storage

    def ensure_storage(self) -> ObjectStorage:
        if self.storage is None:
            raise SystemFailureError("Object storage is not configured")
        return self.storage

    def validate_upload(self, filename: str, content_type: str, content: bytes) -> tuple[str, str, bytes]:
        if not filename or len(filename) > 255:
            raise ValueError("Invalid document filename")
        if content_type not in ALLOWED_DOCUMENT_TYPES:
            raise ValueError("Unsupported document type")
        if not content or len(content) > MAX_DOCUMENT_SIZE:
            raise ValueError("Document exceeds the 10 MB limit")
        return filename, content_type, content

    def upload(self, application_id: UUID, user_id: UUID, filename: str, content_type: str, content: bytes) -> ApplicationDocument:
        application = self.db.get(Application, application_id)
        if application is None:
            raise ResourceNotFoundError("Application not found")
        if application.user_id != user_id:
            raise AuthorizationError("You cannot upload to this application")
        filename, content_type, content = self.validate_upload(filename, content_type, content)
        storage = self.ensure_storage()
        object_key = f"applications/{application_id}/{uuid4().hex}-{filename}"
        storage.put_document(content, object_key, content_type)
        document = ApplicationDocument(
            application_id=application_id,
            object_key=object_key,
            original_filename=filename,
            content_type=content_type,
            size_bytes=len(content),
            uploaded_by=user_id,
        )
        self.db.add(document)
        self.db.flush()
        return document

    def presign_download(self, document_id: UUID, user_id: UUID, expires_in: int = 300) -> str:
        document = self.db.get(ApplicationDocument, document_id)
        if document is None or document.deleted_at is not None:
            raise ResourceNotFoundError("Document not found")
        application = self.db.get(Application, document.application_id)
        if application is None or application.user_id != user_id:
            raise AuthorizationError("You cannot download this document")
        return self.ensure_storage().presign_download(document.object_key, expires_in)
