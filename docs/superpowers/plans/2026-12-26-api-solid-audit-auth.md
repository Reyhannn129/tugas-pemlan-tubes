# API, SOLID, Audit Log, and Authentication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add authenticated REST endpoints, role/membership authorization, shared registration business rules, runtime/persistent audit logging, and testable SOLID components on top of the database layer.

**Architecture:** FastAPI routes depend on Pydantic schemas and business services. Services receive repositories, rule objects, trackers, evaluators, and notifiers through constructor injection. Authentication uses password hashing plus signed Bearer access tokens; audit middleware records every request without secrets and persists entries through a repository.

**Tech Stack:** FastAPI, Pydantic v2, SQLAlchemy 2, PyJWT, Python `hashlib.scrypt`, Pytest.

**Spec:** `docs/superpowers/specs/2026-12-26-portal-event-ukm-design.md`

## Global Constraints

- Error categories remain distinct: validation, authentication/authorization, business, not-found, and system failures.
- Students cannot manage UKM data; UKM staff must have an active `ukm_members` row.
- Event registration reactivates a cancelled row and enforces deadline/duplicate/quota rules.
- Recruitment application validates deadline/duplicate at submission; recruitment quota is checked when staff accepts.
- Audit logs contain IP, endpoint, method, status, nullable user UUID, and metadata; never password, token, or secret.
- REST validation errors return `422`; creates return `201`, reads/updates return `200`, soft deletes return `204` where specified.
- `registration_token` is a UUID and appears only in the successful registration response.

---

### Task 1: Authentication and application exceptions

**Files:**
- Modify: `backend/requirements.txt`
- Modify: `backend/business_logic/exceptions.py`
- Create: `backend/auth/__init__.py`
- Create: `backend/auth/security.py`

**Interfaces:**
- `hash_password(password: str) -> str`
- `verify_password(password: str, encoded_hash: str) -> bool`
- `create_access_token(user_id: UUID, role: str) -> str`
- `decode_access_token(token: str) -> dict[str, str]`
- FastAPI dependencies `get_current_user` and `require_roles(*roles)`

- [ ] Add `PyJWT` to backend requirements.
- [ ] Implement password hashing with random salt and `hashlib.scrypt`; compare with `hmac.compare_digest`.
- [ ] Implement signed JWT access tokens using `SECRET_TOKEN`, with `sub`, `role`, and expiration claims.
- [ ] Define custom exceptions for validation, auth, authorization, duplicate, deadline, quota, invalid transition, not found, and system errors.
- [ ] Add dependencies that load the current user from the database and reject invalid/expired tokens.
- [ ] Test password round-trip, wrong password, token round-trip, expired/invalid token, and role rejection.

---

### Task 2: Repositories and business services

**Files:**
- Create: `backend/data_access/repositories.py`
- Create: `backend/business_logic/rules.py`
- Create: `backend/business_logic/services.py`

**Interfaces:**
- `UserRepository`, `EventRepository`, `RegistrationRepository`, `RecruitmentRepository`, `ApplicationRepository`, `UKMRepository`, and `AuditLogRepository`.
- `RegistrationService.register_event(user_id, event_id) -> EventRegistration`.
- `ApplicationService.submit_application(user_id, recruitment_id, division_id, motivation) -> Application`.
- `ApplicationService.update_status(application_id, status) -> Application`.

- [ ] Implement repository methods using SQLAlchemy `Session`.
- [ ] Implement shared deadline/duplicate/quota rule interfaces without coupling routes to SQLAlchemy details.
- [ ] Make event registration transactional and reactivate `cancelled` rows.
- [ ] Make application submission validate deadline and duplicate; do not increment `accepted_count`.
- [ ] Make acceptance lock/load the `RecruitmentDivision`, enforce quota, increment `accepted_count`, then update status.
- [ ] Enforce active UKM membership for staff-owned resources.
- [ ] Add service tests for success, duplicate, deadline, full event quota, and full recruitment acceptance quota.

---

### Task 3: Audit tracker and middleware

**Files:**
- Create: `backend/audit_log/tracker.py`
- Create: `backend/audit_log/middleware.py`
- Modify: `backend/audit_log/__init__.py`

**Interfaces:**
- `LogEntry = namedtuple("LogEntry", ["ip_address", "endpoint", "status_code"])`.
- `ILogTracker.record_log(entry)` and `get_frequency_by_status()`.
- `MemoryLogTracker` with `Counter`, `defaultdict(list)`, and unique-IP `set`.
- `AuditLogRepository.save_entry(entry, request_metadata)`.

- [ ] Initialize status counts for 200, 404, and 500.
- [ ] Add FastAPI middleware that records response status after every request, including failures.
- [ ] Sanitize authorization headers, cookies, password-like fields, and secret values before persistence.
- [ ] Expose tracker metrics through an admin-only service/route.
- [ ] Test successful and failed request logs, endpoint grouping, status frequency, unique IPs, and secret exclusion.

---

### Task 4: Schemas, exception handlers, and REST routes

**Files:**
- Create: `backend/schemas/api.py`
- Create: `backend/api/dependencies.py`
- Create: `backend/api/routes.py`
- Modify: `backend/main.py`

**Interfaces:**
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`.
- Event list/detail/create/update/delete and event registration/cancellation routes.
- Recruitment list/detail/create/update/delete, application, status, evaluation placeholder, announce, and division quota routes.
- UKM/member/division CRUD routes.
- `/api/v1/users`, `/dashboard`, `/reports`, and `/audit-logs`.
- Swagger remains at `/docs`.

- [ ] Define Pydantic field constraints for all request/response models.
- [ ] Add centralized exception handlers mapping validation/auth/business/system errors to safe responses.
- [ ] Wire `APIRouter(prefix="/api/v1")` into `main.py`.
- [ ] Return `201` for creates, `200` for reads/updates, `204` for specified soft deletes, and `422` for schema validation.
- [ ] Apply role and UKM membership dependencies to protected routes.
- [ ] Mask recruitment accepted/rejected status and quota progress before `announced_at` for student responses.
- [ ] Add API tests for valid requests, empty/wrong/out-of-range fields, duplicate registration, auth, and role denial.

---

### Task 5: SOLID components

**Files:**
- Create: `backend/business_logic/solid.py`
- Create: `backend/tests/test_solid.py`

**Interfaces:**
- `DataProcessor.process(data)`.
- `ReportGenerator.generate(data)` implementing `IReportGenerator`.
- `DataRepository.save/find`.
- `IDataExporter.export(report)` and `DataExporter` implementation.
- `INotifier.notify(message)` with in-app, email simulation, and WhatsApp simulation.
- `NotificationService.send(notifier, message)`.

- [ ] Keep data processing, reporting, export, and persistence in separate classes.
- [ ] Test all notifier implementations through the same caller without `isinstance()`.
- [ ] Test swapping repository/notifier implementations through constructor injection.
- [ ] Test separate report and exporter interfaces.

---

### Task 6: Verification

- [ ] Run targeted auth, service, audit, SOLID, and API tests.
- [ ] Run `python -m pytest -q`.
- [ ] Verify `/docs` route is registered and `/health` remains green.
- [ ] Verify `.env`/secret values are absent from audit output.
- [ ] Commit with subject `feat(api): add authenticated API audit and SOLID services`.
