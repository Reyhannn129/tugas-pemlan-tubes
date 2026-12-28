# Full Portal Integration Design

## Goal

Connect the existing Next.js portal to the existing FastAPI API, PostgreSQL-backed persistence, and Socket.IO service so every backend capability exposed by the repository has a usable frontend flow.

## Scope

The implementation covers the existing API contract only:

- student registration, login, event registration/cancellation, recruitment applications, and personal application status;
- UKM/admin event and recruitment CRUD;
- recruitment division quota management, application review, status changes, evaluation, and announcement;
- admin UKM, member, user, dashboard, audit-log, and report views;
- Socket.IO connection, presence, chat, quota updates, and server health.

The implementation does not invent new domain rules, change database schema, expose database credentials to the browser, or claim the current `/reports` response is a full reporting engine. The existing backend response remains the source of truth.

## Architecture and Data Flow

The browser uses a single frontend API client targeting the Next.js rewrite `/api/backend/*`. Next.js proxies that path to `BACKEND_URL`, defaulting to `http://127.0.0.1:8000`. The client stores only the bearer access token and sends it in the `Authorization` header. PostgreSQL remains reachable only by FastAPI.

The backend continues to own authentication, authorization, validation, quota rules, application visibility, audit logging, and persistence. The frontend renders the response and displays API errors without duplicating those rules.

Socket.IO remains a separate Node service on port `3001`. The browser uses `NEXT_PUBLIC_SOCKET_URL`; the Node process receives the same `SECRET_TOKEN` as FastAPI. A missing socket service must show a disconnected state, not prevent the REST portal from working.

## Frontend Surfaces

### Shared API and session

Create a typed-by-convention JavaScript API module with:

- `apiRequest(path, options)`;
- JSON request and response handling;
- bearer token injection from `localStorage`;
- token removal and a session-expired event on `401`;
- readable extraction of the backend `{ error, message, details }` error shape.

Create a session provider/hook that exposes the current token, decoded role metadata when available from the login response flow, login, register, and logout actions. The client must never trust role metadata for authorization; backend responses remain authoritative.

### Authentication

Add login and registration pages. Registration always sends the backend-supported student role. Login stores the returned `access_token`, refreshes session state, and redirects to the portal. Logout clears the token and returns to login. Protected actions show an authentication prompt when no token exists.

### Student flow

Extend event and recruitment cards with real actions:

- event registration calls `POST /api/v1/events/{event_id}/registrations`;
- event cancellation calls `DELETE /api/v1/events/{event_id}/registrations/me`;
- recruitment application opens a form with division selection and motivation, then calls `POST /api/v1/recruitments/{recruitment_id}/applications`;
- a student application view calls `GET /api/v1/applications/me` and displays the returned visible status.

After mutation, refresh the relevant portal/application data. Display backend validation and business-rule errors in the existing toast/UI pattern.

### UKM/admin flow

Add role-gated management views that call the existing endpoints:

- events: list, create, edit, soft-delete;
- recruitments: list, create, edit, soft-delete, announce;
- divisions: list, create, edit, delete;
- recruitment division quotas: update the existing quota endpoint;
- applications: list by recruitment, update status, and request evaluation;
- UKM: list, create, edit, soft-delete;
- members: list, add, and remove;
- users: list, update, and soft-delete;
- admin dashboard and audit logs: render aggregate data;
- reports: render the exact existing backend status/message response.

The UI may hide controls by role for usability, but every mutation still relies on backend authorization and displays `403` responses.

### Realtime flow

Keep the current realtime panel but connect its actions and state to the running Socket.IO service. Use the stored bearer token when available. Show connection state, online count, chat history/messages, and quota updates. Chat submission is disabled with a clear message when the user is not authenticated or disconnected.

## Error and Loading Behavior

Every API-backed surface has loading, empty, success, and error states. A failed SSR/CSR portal fetch may retain the current demo fallback only for the public landing view, with an explicit warning. Authenticated management and mutation views must not silently replace failed API data with demo data.

Use the backend status codes as follows:

- `401`: clear the session and request login;
- `403`: show insufficient-permission feedback;
- `404`: show resource-not-found feedback;
- `409` or domain error: show the backend message;
- `422`: show validation details beside or below the form;
- network failure: show retryable connection feedback.

## Configuration

Document and use these runtime values:

```env
# project root .env
DATABASE_URL=postgresql+psycopg://...
SECRET_TOKEN=the same secret used by FastAPI and Socket.IO

# frontend/.env.local, optional because defaults exist
BACKEND_URL=http://127.0.0.1:8000
NEXT_PUBLIC_SOCKET_URL=http://127.0.0.1:3001
```

The frontend never receives `DATABASE_URL`.

## Verification

Verify the existing backend tests and add focused frontend/API-client tests for:

- successful login and bearer injection;
- `401` session clearing;
- event registration and cancellation request paths;
- application submission validation and refresh;
- role-gated management actions;
- Socket.IO disconnected and authenticated states.

Run the frontend build and the focused backend tests after the final edit. Manually verify the browser flow through register/login, event registration, recruitment application, and an admin status update against the PostgreSQL-backed backend.
