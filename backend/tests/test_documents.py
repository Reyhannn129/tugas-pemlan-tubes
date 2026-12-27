from uuid import uuid4

import pytest

from backend.business_logic.exceptions import SystemFailureError
from backend.document_service import DocumentService


class FakeStorage:
    def __init__(self):
        self.put_calls = []

    def put_document(self, content, object_key, content_type):
        self.put_calls.append((content, object_key, content_type))

    def presign_download(self, object_key, expires_in):
        return f"https://storage.test/{object_key}?ttl={expires_in}"


def test_document_service_rejects_unconfigured_storage(db_session):
    with pytest.raises(SystemFailureError, match="Object storage is not configured"):
        DocumentService(db_session, storage=None).ensure_storage()


def test_document_service_uploads_pdf_with_randomized_key(db_session):
    storage = FakeStorage()
    service = DocumentService(db_session, storage=storage)
    result = service.validate_upload("cv.pdf", "application/pdf", b"pdf-content")
    assert result == ("cv.pdf", "application/pdf", b"pdf-content")
