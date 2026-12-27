# Complete Product Features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add complete student, UKM/admin, notification, reporting, and S3-compatible document flows to the existing FastAPI/PostgreSQL and Next.js portal.

**Architecture:** Extend the existing SQLAlchemy models and Alembic migrations with document metadata and notifications. Keep domain authorization in FastAPI, isolate object storage behind an adapter, and expose short-lived presigned URLs. Extend the shared frontend API/session layer with detail, profile, application, notification, and management pages while keeping WebSocket updates as cache invalidation hints.

**Tech Stack:** FastAPI, SQLAlchemy 2, Alembic, PostgreSQL, boto3-compatible S3 API, Pydantic 2, Next.js 15, React 19, Socket.IO, Vitest, pytest.

**Spec:** `docs/superpowers/specs/2026-12-27-complete-product-features-design.md`

## Global Constraints

- Never log passwords, tokens, storage credentials, or document contents.
- Browsers never receive `DATABASE_URL` or object-storage credentials.
- Backend authorization is authoritative; frontend role checks only control usability.
- Application documents use randomized object keys and short-lived presigned URLs.
- Missing S3 configuration fails document operations clearly but does not break non-document portal flows.
- Existing API response contracts remain backward compatible.
- Run focused tests after each task and the full project checks only after the final edit.

---

### Task 1: Database Models and Migration

**Files:**
- Modify: `backend/models.py`
- Create: `database/migrations/versions/0002_documents_notifications.py`
- Test: `backend/tests/test_models.py`

**Interfaces:**
- Add `ApplicationDocument` with `id`, `application_id`, `object_key`, `original_filename`, `content_type`, `size_bytes`, `uploaded_by`, `created_at`, and `deleted_at`.
- Add `Notification` with `id`, `user_id`, `type`, `title`, `message`, `resource_type`, `resource_id`, `read_at`, and `created_at`.
- Add relationships from `Application` to documents and from `User` to notifications/documents.

- [ ] Write failing model tests asserting document and notification rows persist with foreign keys and unread notification ordering.
- [ ] Run `python -m pytest backend/tests/test_models.py -q` and verify failure because the models/tables do not exist.
- [ ] Implement models, indexes, relationships, and UUID/default conventions matching existing models.
- [ ] Write Alembic upgrade/downgrade for both tables, foreign keys, indexes, and nullable resource fields.
- [ ] Run the focused tests against the test database and verify pass.

---

### Task 2: Object Storage Adapter and Document API

**Files:**
- Modify: `backend/requirements.txt`
- Create: `backend/storage.py`
- Create: `backend/document_service.py`
- Modify: `backend/config.py`
- Modify: `backend/schemas/api.py`
- Modify: `backend/api/routes.py`
- Create: `backend/tests/test_documents.py`

**Interfaces:**
- `ObjectStorage` protocol exposes `put_document(content, object_key, content_type)`, `presign_download(object_key, expires_in)`, and `delete_object(object_key)`.
- `S3ObjectStorage` reads `S3_ENDPOINT_URL`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, and `S3_PRESIGNED_URL_TTL_SECONDS`.
- `DocumentService.upload(application_id, user_id, upload)` validates authorization, MIME type, and size, stores a random key, and returns `DocumentResponse`.
- Routes: `POST /applications/{application_id}/documents` and `GET /documents/{document_id}/download`.

- [ ] Add failing tests for missing configuration, rejected MIME/size, randomized object key, student ownership, reviewer authorization, and presigned download authorization.
- [ ] Run `python -m pytest backend/tests/test_documents.py -q` and verify failure before implementation.
- [ ] Add the S3-compatible SDK dependency and configuration getters with explicit errors only when document operations are invoked.
- [ ] Implement the adapter and service with dependency injection so tests use a deterministic in-memory fake without touching production storage.
- [ ] Add multipart route handling, response schemas, and error mapping.
- [ ] Run document tests and backend API tests.

---

### Task 3: Notifications, Profile, and Reporting APIs

**Files:**
- Create: `backend/notification_service.py`
- Modify: `backend/business_logic/service.py`
- Modify: `backend/schemas/api.py`
- Modify: `backend/api/routes.py`
- Create: `backend/tests/test_notifications_profile_reports.py`

**Interfaces:**
- `NotificationService.create(user_id, type, title, message, resource_type=None, resource_id=None)` returns a persisted notification.
- Routes: `GET /notifications`, `PATCH /notifications/{notification_id}/read`, `POST /notifications/read-all`.
- Routes: `GET /me`, `PATCH /me`, `POST /me/password`.
- Route: `GET /reports/summary` returns `{ events, recruitments, registrations, applications, quotas }` aggregate sections.

- [ ] Write failing tests for unread ordering/read state, profile update, current-password validation, password replacement, and report totals.
- [ ] Run the focused tests and verify the expected missing-route failures.
- [ ] Implement notification persistence and invoke it from application status changes and recruitment announcements after successful domain mutation.
- [ ] Implement profile/password schemas and routes using the existing password hashing helpers.
- [ ] Implement aggregate queries with explicit role checks.
- [ ] Run focused tests and existing backend tests.

---

### Task 4: Student Detail, Application, Profile, and Notification UI

**Files:**
- Modify: `frontend/lib/api.js`
- Create: `frontend/lib/student.js`
- Create: `frontend/app/events/[eventId]/page.js`
- Create: `frontend/app/recruitments/[recruitmentId]/page.js`
- Create: `frontend/app/profile/page.js`
- Create: `frontend/app/notifications/page.js`
- Modify: `frontend/app/applications/page.js`
- Modify: `frontend/components/portal-shell.jsx`
- Create: `frontend/lib/student.test.js`

**Interfaces:**
- Student helpers call detail, registration, application, document, profile, and notification routes through `apiRequest`.
- Detail pages consume URL params and render backend data, registration state, application state, and retryable errors.
- Profile page calls `/me` and `/me/password`.
- Notification page calls `/notifications` and read endpoints.

- [ ] Write failing Vitest tests for detail URL construction, application payload, multipart upload without manually setting `Content-Type`, and notification read actions.
- [ ] Run focused frontend tests and verify failure before implementation.
- [ ] Implement helpers and pages with loading, empty, error, and success states.
- [ ] Replace portal card actions with links to detail routes and link account notifications/profile/application pages in the shell.
- [ ] Add upload form accepting configured document types and showing backend errors.
- [ ] Run focused tests and `npm run build`.

---

### Task 5: Complete UKM/Admin Tables and Reporting UI

**Files:**
- Modify: `frontend/lib/management.js`
- Modify: `frontend/components/management-panel.jsx`
- Modify: `frontend/components/management-operations.jsx`
- Create: `frontend/components/report-summary.jsx`
- Create: `frontend/lib/management.test.js`

**Interfaces:**
- Management helpers add event registrations, recruitment divisions, evaluation details, reports summary, profile-independent user/member operations, and document downloads.
- Management UI renders searchable event registrations, division quota editors, application evaluation results, document download actions, user/member actions, dashboard aggregates, audit data, and report sections.

- [ ] Write failing tests for registration list, quota update, report summary, evaluation retrieval, and document download URL calls.
- [ ] Run focused tests and verify failure before implementation.
- [ ] Implement helpers and table controls with server-backed refresh after mutations.
- [ ] Replace UUID-only management inputs with selectable data from `/users`, `/ukm`, `/recruitments`, and division endpoints.
- [ ] Render evaluation details only for authorized management roles and show backend permission errors.
- [ ] Add report summary cards/tables from `/reports/summary`.
- [ ] Run frontend tests and build.

---

### Task 6: WebSocket Notifications and Realtime Refresh

**Files:**
- Modify: `websocket-server/server.js`
- Modify: `frontend/components/realtime-panel.jsx`
- Modify: `backend/api/routes.py`
- Create: `websocket-server/test/notifications.test.js`

**Interfaces:**
- Socket events: `notification:new`, `application:update`, `quota:update`, `presence:update`, and existing chat events.
- Backend publishes notification events through the existing internal WebSocket publisher without exposing secrets.

- [ ] Write failing WebSocket tests for authenticated notification delivery and rejection of invalid tokens.
- [ ] Run `npm test` in `websocket-server` and verify the new tests fail for missing event handling.
- [ ] Implement server event validation and frontend handlers that refresh notification/application data.
- [ ] Add backend publication after notification creation using the existing internal publisher contract.
- [ ] Run WebSocket and backend realtime tests.

---

### Task 7: Documentation, Migration, and Full Verification

**Files:**
- Modify: `README.md`
- Modify: `.env.example`
- Test: `backend/tests`, `frontend` tests/build, `websocket-server` tests

**Interfaces:**
- Root `.env` contains database and application secrets.
- S3-compatible values are documented without real credentials.
- MinIO/S3 integration tests run only when explicit test storage variables are present.

- [ ] Update `.env.example` with the S3-compatible variables and document MinIO/S3 startup.
- [ ] Run `alembic upgrade head` against the configured PostgreSQL database.
- [ ] Run `python -m pytest backend/tests -q`.
- [ ] Run `cd frontend && npm test -- --run` and `npm run build`.
- [ ] Run `cd websocket-server && npm test`.
- [ ] Start backend, frontend, and WebSocket; manually verify login, detail view, registration, application, notification, admin review, report summary, and document upload when storage is configured.
- [ ] Report storage verification separately if no S3/MinIO endpoint is configured.
