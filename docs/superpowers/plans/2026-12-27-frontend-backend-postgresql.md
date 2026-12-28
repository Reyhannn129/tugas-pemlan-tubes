# Frontend–Backend–PostgreSQL Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Next.js SSR/CSR portal consume the FastAPI `/api/v1/portal` snapshot backed by the configured PostgreSQL database, with explicit connection diagnostics and reproducible local setup.

**Architecture:** PostgreSQL is accessed only by FastAPI through SQLAlchemy using `DATABASE_URL`. Next.js server-side requests use `BACKEND_URL`; browser-side requests use the existing Next.js rewrite `/api/backend/*`, so no database credential or direct database connection reaches the browser. The existing demo fallback remains available but is labeled and tested as an error path rather than being mistaken for live data.

**Tech Stack:** PostgreSQL 15+, SQLAlchemy 2, psycopg 3, Alembic, FastAPI, Next.js App Router, Vitest, pytest.

**Spec:** `docs/superpowers/plans/2026-12-27-frontend-backend-postgresql.md` (approved integration design from the conversation)

## Global Constraints

- `DATABASE_URL` is backend-only and must never be exposed through `NEXT_PUBLIC_*` variables or browser code.
- SSR uses `BACKEND_URL`; CSR uses `/api/backend/v1` and the Next.js rewrite.
- PostgreSQL schema is created only through Alembic migrations.
- The portal endpoint remains public and returns only public event/recruitment data.
- The demo fallback must never hide a failed API request without setting an explicit error message.
- Existing unrelated working-tree changes are user-owned and must not be reverted or committed.

---

### Task 1: Lock the live portal contract with backend tests

**Files:**
- Create: `backend/tests/test_portal_api.py`
- Modify: `backend/tests/conftest.py` only if the existing fixture cannot support the test
- Read: `backend/api/routes.py`, `backend/models/entities.py`

**Interfaces:**
- Consumes: `GET /api/v1/portal`, `get_db` dependency override, SQLAlchemy test session.
- Produces: deterministic assertions that the endpoint serializes PostgreSQL-backed model data into the exact event/recruitment shape consumed by `frontend/lib/data.js`.

- [ ] Write a failing test that inserts one UKM, one event, one recruitment, two divisions, and one recruitment-division row into the test database, then asserts `/api/v1/portal` returns string IDs, ISO-compatible datetime values, UKM names, event quota fields, and recruitment division quotas.
- [ ] Run `pytest backend/tests/test_portal_api.py -q` and confirm the test fails only if the endpoint contract or test setup is incorrect.
- [ ] Keep the current endpoint implementation if the new test passes against it; change only the smallest serialization/query issue exposed by the test.
- [ ] Run `pytest backend/tests/test_portal_api.py -q` and confirm it passes.

### Task 2: Make frontend live-data and fallback behavior testable

**Files:**
- Create or modify: `frontend/lib/data.test.js`
- Modify: `frontend/lib/data.js` only if tests expose a contract gap

**Interfaces:**
- Consumes: `fetchPortalData()` and its existing `samplePortalData` fallback.
- Produces: a testable contract where a successful API response returns `{ source: "api", errorMessage: null }`, and a failed request returns `{ source: "sample", errorMessage: <explicit message> }`.

- [ ] Write the success test first with a real `Response` containing event/recruitment JSON and assert the API source and normalized arrays.
- [ ] Run `npm test -- --run frontend/lib/data.test.js` from the repository root equivalent (`cd frontend; npm test -- --run lib/data.test.js`) and confirm the test executes and fails for the missing test harness/configuration rather than silently passing.
- [ ] Write the failure-path test and assert the demo fallback is selected with a non-empty connection error message.
- [ ] Run the focused Vitest file and confirm both expected failures are meaningful.
- [ ] Implement only required changes to `fetchList`/`fetchPortalData`; do not remove the safe demo fallback.
- [ ] Run `cd frontend; npm test -- --run lib/data.test.js` and confirm both tests pass.

### Task 3: Verify and document local PostgreSQL wiring

**Files:**
- Modify: `README.md` in the local configuration/run section
- Modify: `.env.example` only if the documented variables do not match runtime usage
- Read-only verification: `.env`, `alembic.ini`, `database/migrations/env.py`, `backend/config.py`

**Interfaces:**
- Consumes: the existing `.env` `DATABASE_URL`, Alembic config, and backend startup commands.
- Produces: exact Windows PowerShell commands for database creation, migration, seed, backend, and frontend startup; no secret values are documented.

- [ ] Add a concise connection sequence: create `ukm_portal`, copy `.env.example` to `.env`, set `DATABASE_URL`, run `alembic upgrade head`, run `python -m backend.seed_demo`, then start FastAPI and Next.js.
- [ ] Document the three diagnostic requests: `GET http://127.0.0.1:8000/health`, `GET http://127.0.0.1:8000/api/v1/portal`, and browser `/ssr` or `/csr`.
- [ ] State that a browser must not receive `DATABASE_URL`; CSR uses `/api/backend/v1` rewrite.
- [ ] Confirm documentation has no actual password, token, or access key.

### Task 4: Run the real PostgreSQL integration path

**Files:**
- No source changes unless a preceding test identifies a defect.

**Interfaces:**
- Consumes: `.env` `DATABASE_URL`, Alembic migration, seed script, FastAPI app, Next.js dev server.
- Produces: evidence that PostgreSQL contains the schema and seed rows and that SSR and CSR display database-backed data.

- [ ] Check PostgreSQL availability using the configured local host/port without printing secrets.
- [ ] Run `alembic upgrade head` using the project virtual environment.
- [ ] Run `python -m backend.seed_demo` and confirm the idempotent seed output.
- [ ] Start FastAPI and verify `/health` plus `/api/v1/portal` with HTTP requests.
- [ ] Start or reuse Next.js and verify `/ssr` and `/csr` through a real browser; confirm the page does not show the backend-fallback error.
- [ ] Verify the CSR browser request goes to `/api/backend/v1/portal`, not directly to PostgreSQL.

### Task 5: Final verification

**Files:**
- No source changes.

- [ ] Run the focused backend portal test and the existing backend tests covering API behavior.
- [ ] Run the frontend Vitest suite.
- [ ] Run `cd frontend; npm run build`.
- [ ] Re-check browser SSR and CSR after the last source edit.
- [ ] Report exact commands and observed results, including any unrelated pre-existing failures.
