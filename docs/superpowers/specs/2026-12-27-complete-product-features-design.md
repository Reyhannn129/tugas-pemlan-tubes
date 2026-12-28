# Complete Product Features Design

## Goal

Turn the currently connected portal into a complete student, UKM administrator, and platform administrator product while preserving the existing FastAPI contracts and PostgreSQL data.

## Scope

### Student

- Event and recruitment detail pages with real backend data.
- Event registration, cancellation, registration history, and registration state.
- Recruitment application with division selection, motivation, and document upload.
- Application timeline showing status, evaluation visibility rules, and recruitment title.
- Student profile and password change.
- In-app notifications for application status and announcements.

### UKM administrator and platform administrator

- Dashboard aggregates with event, recruitment, participant, quota, application, and status counts.
- Event and recruitment create/edit/archive/detail views.
- Event registrations table with search and cancellation/status visibility.
- Recruitment division quota editor.
- Application review table with status changes, evaluation result, and document download.
- UKM, division, member, and user management.
- Audit log table with pagination-ready response shape.
- Reports backed by PostgreSQL aggregates rather than a placeholder response.

### Storage

Application documents use an S3-compatible object store. PostgreSQL stores document metadata and object keys; browsers never receive storage credentials. Downloads use short-lived presigned URLs.

Required environment values:

```env
S3_ENDPOINT_URL=
S3_BUCKET=
S3_ACCESS_KEY_ID=
S3_SECRET_ACCESS_KEY=
S3_REGION=us-east-1
S3_PRESIGNED_URL_TTL_SECONDS=300
```

The backend must fail document operations with a clear configuration error when storage is not configured; ordinary portal and non-document flows remain usable.

## Data Model

Add an Alembic migration with:

- `application_documents`: `id`, `application_id`, `object_key`, `original_filename`, `content_type`, `size_bytes`, `uploaded_by`, `created_at`, and soft-delete timestamp; foreign keys reference applications and users with restrictive deletion.
- `notifications`: `id`, `user_id`, `type`, `title`, `message`, optional `resource_type`, optional `resource_id`, `read_at`, and `created_at`.

Add indexes on `application_documents.application_id`, `notifications.user_id`, and unread notification lookup `(user_id, read_at, created_at)`.

## Backend Contracts

Add schemas and routes under `/api/v1`:

- `GET /events/{event_id}/registrations/me` remains the student registration state endpoint.
- `GET /events/{event_id}/registrations` lists registrations for authorized UKM/admin users.
- `GET /recruitments/{recruitment_id}/divisions` returns divisions with IDs and quotas.
- `GET /applications/{application_id}/evaluations` returns evaluation results for authorized reviewers and permitted applicant visibility.
- `POST /applications/{application_id}/documents` accepts one multipart document, validates content type and configured size limit, uploads through an injected object-storage adapter, and returns metadata.
- `GET /documents/{document_id}/download` returns a short-lived presigned URL for an authorized user.
- `GET /notifications`, `PATCH /notifications/{notification_id}/read`, and `POST /notifications/read-all` serve in-app notifications.
- `GET /me`, `PATCH /me`, and `POST /me/password` support profile and password changes.
- `GET /reports/summary` returns explicit aggregate sections for events, recruitment, applications, quotas, and registrations.

All routes retain backend authorization as the source of truth. Status changes and announcements create notifications transactionally with their domain mutation where possible. The object-storage adapter exposes `put_document`, `presign_download`, and `delete_object`; production code depends on the adapter interface rather than a concrete SDK client.

## Frontend Architecture

Keep the existing shared `apiRequest` and session provider. Add data helpers and pages for details, applications, profile, notifications, and management. Use URL route parameters for resource identity. Every API surface has loading, empty, validation, permission, network, and retry states.

Upload uses a file input with client-side size/type hints, but the backend validates again. The browser submits `FormData` without manually setting `Content-Type`. Download buttons navigate to the presigned URL returned by the backend.

Management tables use server responses and simple client-side search; no client-side authorization is trusted. WebSocket updates invalidate or refresh notifications and affected application/quota data, while REST remains the source of truth after reconnect.

## Error and Security Rules

- Never log passwords, tokens, storage credentials, or document contents.
- Reject unsupported document MIME types and files above the configured limit.
- Use randomized object keys; never use the original filename as the object key.
- Keep presigned URLs short-lived.
- Return `401` for missing/expired authentication, `403` for role/resource denial, `404` for missing resources, `409` for domain conflicts, and `422` for validation errors.
- Avoid leaking evaluation details to students unless the existing visibility rule allows them.

## Verification

Add backend tests for migration-backed document metadata, storage adapter calls, upload validation, presigned download authorization, notification creation/read state, profile/password changes, and report aggregation. Add frontend tests for API payloads, upload FormData behavior, notification state, detail loading, and management mutations. Run backend tests, frontend tests/build, WebSocket tests, and a local integration smoke flow. Full document upload verification requires an S3-compatible endpoint such as MinIO and explicit test credentials.
