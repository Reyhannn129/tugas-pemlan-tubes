# Full Portal Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect the existing Next.js portal to the FastAPI/PostgreSQL API and Socket.IO service for all backend capabilities already exposed by the repository.

**Architecture:** The browser uses a shared frontend API client through the existing Next.js `/api/backend/*` rewrite. FastAPI remains responsible for authorization, validation, business rules, and PostgreSQL persistence. A session provider supplies bearer-token state to frontend pages, while a role-aware management surface consumes the existing admin and UKM endpoints. Socket.IO remains a separate service on port 3001.

**Tech Stack:** Next.js 15 App Router, React 19, JavaScript, Tailwind CSS, FastAPI, SQLAlchemy, PostgreSQL, Socket.IO.

**Spec:** `docs/superpowers/specs/2026-12-27-full-portal-integration-design.md`

## Global Constraints

- Keep database credentials server-side; the browser must never receive `DATABASE_URL`.
- Use the existing `/api/v1` backend paths and response/error shapes; do not duplicate authorization rules in the frontend.
- Preserve the public portal demo fallback only for failed public portal reads; authenticated surfaces must show API errors.
- Use the existing `localStorage` browser conventions for `access_token` and favorites.
- Keep Socket.IO optional for REST functionality; a disconnected socket must not break the portal.
- Run focused tests/build checks only after the last edit in each implementation wave.

---

### Task 1: Shared API Client and Session

**Files:**
- Create: `frontend/lib/api.js`
- Create: `frontend/lib/session.js`
- Create: `frontend/components/session-provider.jsx`
- Create: `frontend/app/login/page.js`
- Create: `frontend/app/register/page.js`
- Modify: `frontend/app/layout.js`
- Modify: `frontend/components/portal-shell.jsx`
- Test: `frontend/lib/api.test.js`

**Interfaces:**
- `apiRequest(path, options)` returns parsed JSON or `null` for a successful empty response and throws an error containing `status`, `code`, `message`, and optional `details`.
- `SessionProvider` exposes `{ token, user, login, register, logout, isAuthenticated }` through `useSession()`.
- Login stores `access_token`; logout removes it and emits the session-expired state.

- [ ] **Step 1: Write failing API-client tests** covering bearer injection, JSON body encoding, backend error extraction, and `401` token clearing.
- [ ] **Step 2: Run `npm test -- lib/api.test.js` from `frontend` and verify the tests fail because the client does not exist.
- [ ] **Step 3: Implement `frontend/lib/api.js` using `/api/backend/v1` in the browser and JSON/error handling for the backend response shape.
- [ ] **Step 4: Run the focused test and verify it passes.
- [ ] **Step 5: Implement `session.js` and `session-provider.jsx`; use the login response token and decode only the JWT payload for display, never for authorization.
- [ ] **Step 6: Add login/register pages and wire `SessionProvider` into `layout.js`.
- [ ] **Step 7: Add session state, login/logout links, and role label to `PortalShell` without exposing database configuration.
- [ ] **Step 8: Run the focused API test and `npm run build` from `frontend`.

---

### Task 2: Student Event and Recruitment Flows

**Files:**
- Create: `frontend/components/student-actions.jsx`
- Create: `frontend/app/applications/page.js`
- Modify: `frontend/lib/data.js`
- Modify: `frontend/components/portal-dashboard.jsx`
- Modify: `frontend/components/portal-shell.jsx`
- Test: `frontend/lib/student-actions.test.js`

**Interfaces:**
- `fetchPortalData()` remains the public snapshot loader.
- Student actions call `POST /events/{id}/registrations`, `DELETE /events/{id}/registrations/me`, and `POST /recruitments/{id}/applications` through `apiRequest`.
- Applications page calls `GET /applications/me`.

- [ ] **Step 1: Write failing tests for event registration, cancellation, application payload `{ division_id, motivation }`, and unauthenticated action rejection.
- [ ] **Step 2: Run the focused test and verify the missing student action module fails.
- [ ] **Step 3: Implement the action module with token-aware API calls and refresh callbacks.
- [ ] **Step 4: Run the focused test and verify it passes.
- [ ] **Step 5: Replace the card placeholder notification in `portal-dashboard.jsx` with authenticated event registration/cancellation and recruitment application UI.
- [ ] **Step 6: Add a student application-status page and navigation link.
- [ ] **Step 7: Keep favorites local-only and refresh public data after successful event mutation.
- [ ] **Step 8: Run the focused frontend tests and build.

---

### Task 3: UKM and Admin Management Surface

**Files:**
- Create: `frontend/app/manage/page.js`
- Create: `frontend/components/management-panel.jsx`
- Create: `frontend/components/management-forms.jsx`
- Create: `frontend/lib/management.js`
- Test: `frontend/lib/management.test.js`

**Interfaces:**
- Management helpers use `apiRequest` for existing endpoints: events, recruitments, divisions, recruitment quotas, applications, UKM, members, users, dashboard, audit logs, and reports.
- `ManagementPanel` receives session role and renders only the relevant control groups; backend remains authoritative for access.

- [ ] **Step 1: Write failing tests for management helper URLs/methods/payloads, including event CRUD, recruitment announcement, status update, evaluation, and reports.
- [ ] **Step 2: Run the focused test and verify the missing management module fails.
- [ ] **Step 3: Implement `management.js` as thin endpoint wrappers with no duplicated domain validation.
- [ ] **Step 4: Run the focused test and verify it passes.
- [ ] **Step 5: Implement the management panel with tabs for event/recruitment operations, applications, UKM/divisions/members, users, audit, dashboard, and reports.
- [ ] **Step 6: Add forms matching backend schemas, including ISO datetime fields, nonnegative quotas, and 20-character minimum motivation only in student forms.
- [ ] **Step 7: Add loading, empty, success, `401`, `403`, `404`, `409`, `422`, and network error states.
- [ ] **Step 8: Run focused tests and frontend build.

---

### Task 4: WebSocket Runtime and Frontend Realtime Actions

**Files:**
- Create: `websocket-server/.env.example`
- Modify: `frontend/components/realtime-panel.jsx`
- Modify: `frontend/README.md`
- Modify: `README.md`
- Test: `websocket-server/test/server.test.js`

**Interfaces:**
- Socket URL is `NEXT_PUBLIC_SOCKET_URL || http://127.0.0.1:3001`.
- Node server receives `SECRET_TOKEN` from its process environment and serves `GET /health`.
- Chat sends `chat:send`; quota and presence use the existing server event names.

- [ ] **Step 1: Add a focused server health/auth test that fails if the runtime does not enforce the shared secret contract.
- [ ] **Step 2: Run `npm test` from `websocket-server` and verify the new assertion fails for the missing runtime setup.
- [ ] **Step 3: Add `.env.example` and document PowerShell startup with the same `SECRET_TOKEN` as FastAPI.
- [ ] **Step 4: Update the realtime panel to use session token state, disable chat when unauthenticated/disconnected, and display server errors.
- [ ] **Step 5: Run the WebSocket tests and frontend build.

---

### Task 5: End-to-End Verification and Documentation

**Files:**
- Modify: `README.md`
- Test: existing backend tests and frontend/WebSocket focused tests

**Interfaces:**
- PostgreSQL remains configured through the root `.env` `DATABASE_URL`.
- Frontend starts on port 3000, FastAPI on port 8000, and Socket.IO on port 3001.

- [ ] **Step 1: Run backend focused tests covering API auth, events, applications, evaluation, and realtime.
- [ ] **Step 2: Run frontend focused tests and `npm run build`.
- [ ] **Step 3: Run WebSocket tests.
- [ ] **Step 4: Start all three services and manually verify register, login, event registration/cancellation, recruitment application, management status update, and realtime connection.
- [ ] **Step 5: Update README with exact startup commands, environment variables, and the supported role flows.
- [ ] **Step 6: Report any unrelated pre-existing failures separately from integration failures.
