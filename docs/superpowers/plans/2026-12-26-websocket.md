# WebSocket and Real-Time Monitoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a secured Socket.IO service for presence, timestamped chat, public quota updates, five-second snapshots, and a browser monitoring panel connected to FastAPI quota changes.

**Architecture:** `websocket-server/server.js` owns the Socket.IO protocol and an HTTP internal endpoint. It verifies optional JWTs with the same HS256 secret as FastAPI, stores only public user identifiers in messages, filters recruitment quota before announcement, and emits `server:tick` every five seconds. `backend/realtime/publisher.py` is an injected outbound publisher called after committed event registration/cancellation; it is best-effort so the main transaction remains correct. `RealtimePanel` is an isolated Next client component that subscribes to public events and never renders `accepted_count` before announcement.

**Tech Stack:** Node.js 20, Socket.IO 4, `jsonwebtoken`, `socket.io-client`, Node built-in test runner, Python `urllib`, FastAPI, Next.js client component.

**Spec:** `docs/superpowers/specs/2026-12-26-portal-event-ukm-design.md` sections 21 and 21.1–21.4.

## Global Constraints

- Socket.IO server listens on port 3001 by default.
- Internal endpoint is `POST /internal/quota-update` and requires exact `X-Internal-Secret` equality with `SECRET_TOKEN`.
- Client handshake token is optional for public data; invalid token is rejected.
- Authenticated clients may send `chat:send`; unauthenticated clients receive a controlled error.
- Chat history is in memory and capped at 50 messages; token values never enter messages or logs.
- `presence:update`, `connection:status`, `chat:message`, `quota:update`, and `server:tick` use the names from the design spec.
- `server:tick` broadcasts every five seconds and never includes secrets, hidden decisions, `accepted_count`, or derived acceptance metrics before `announced_at`.
- FastAPI publishes only after a successful database commit; publisher failures do not roll back the committed registration.

---

### Task 1: Socket.IO server and protocol

**Files:**
- Create: `websocket-server/package.json`
- Create: `websocket-server/server.js`
- Create: `websocket-server/test/server.test.js`

**Interfaces:**
- `createRealtimeServer({ httpServer, secret, intervalMs, logger }) -> { io, close }`.
- `POST /internal/quota-update` body `{ resource_type, resource_id, remaining_quota, announced }`.

- [ ] Implement optional handshake JWT verification with HS256 and `sub`/`role` claims.
- [ ] Track online sockets and broadcast `presence:update` plus `connection:status`.
- [ ] Accept authenticated `chat:send`, create public `user_id`, timestamp, and cap history at 50.
- [ ] Keep guests on public-only data and reject invalid tokens without logging token content.
- [ ] Validate internal secret with constant-time comparison and sanitize recruitment payloads before announcement.
- [ ] Emit visible `server:tick` snapshots at the configured interval and clear the interval on close.
- [ ] Test two clients, chat delivery, disconnect presence, internal secret rejection, quota filtering, and periodic tick.

---

### Task 2: FastAPI quota publisher integration

**Files:**
- Create: `backend/realtime/__init__.py`
- Create: `backend/realtime/publisher.py`
- Modify: `backend/business_logic/services.py`
- Modify: `.env.example`
- Create: `backend/tests/test_realtime.py`

**Interfaces:**
- `QuotaPublisher.publish(payload) -> bool`.
- `NodeQuotaPublisher.from_env()` and `publish(payload) -> bool`.
- `RegistrationService(db, quota_publisher=None)`.

- [ ] Implement environment-backed `WEBSOCKET_INTERNAL_URL` and `SECRET_TOKEN` header delivery without logging the secret.
- [ ] Publish event remaining quota after register and cancel commits.
- [ ] Make the publisher injectable for deterministic tests.
- [ ] Test payload shape, missing configuration no-op, successful HTTP response, failed HTTP response, and registration transaction behavior.

---

### Task 3: Frontend real-time panel

**Files:**
- Create: `frontend/components/realtime-panel.jsx`
- Modify: `frontend/components/portal-dashboard.jsx`
- Modify: `frontend/package.json`
- Modify: `frontend/package-lock.json`

**Interfaces:**
- `RealtimePanel({ socketUrl })` connects with `{ auth: { token } }` only when `localStorage.access_token` exists.
- Public rendering uses only `online_users`, connection status, latest timestamped message, and visible quota payload.

- [ ] Add `socket.io-client`.
- [ ] Subscribe and clean up all required events.
- [ ] Show connected/disconnected status, online count, latest public quota, and chat history without rendering token or hidden acceptance fields.
- [ ] Add an authenticated chat input with a controlled error for guests.
- [ ] Place the panel alongside the dashboard metrics without breaking mobile layout.

---

### Task 4: Verification and delivery

- [ ] Run Node tests with `npm test` in `websocket-server/`.
- [ ] Run backend real-time tests and the full Pytest suite.
- [ ] Run frontend `npm run build`.
- [ ] Open two browser sessions against the Socket.IO server, verify presence 1 → 2 → 1, chat timestamp/history, connection status, and event quota update.
- [ ] Verify recruitment updates before announcement do not expose `accepted_count` or derived acceptance progress.
- [ ] Commit with subject `feat(realtime): add Socket.IO monitoring and quota updates`.
