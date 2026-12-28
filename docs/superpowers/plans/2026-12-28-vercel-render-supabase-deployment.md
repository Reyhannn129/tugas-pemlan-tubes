# Vercel Render Supabase Deployment Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prepare the portal for one public Vercel URL backed by Render FastAPI/WebSocket services and Supabase PostgreSQL.

**Architecture:** Vercel serves the Next.js frontend. Render runs two independent web services: FastAPI and Socket.IO. Supabase supplies PostgreSQL. Browser users see only the Vercel URL; backend and WebSocket URLs remain deployment configuration values.

**Tech Stack:** Next.js 15, FastAPI/Uvicorn, Node.js/Socket.IO, PostgreSQL/Supabase, Render Blueprint.

**Spec:** `docs/superpowers/specs/2026-12-27-full-portal-integration-design.md`

## Global Constraints

- `DATABASE_URL` is server-only and must never use the `NEXT_PUBLIC_` prefix.
- FastAPI and Socket.IO must receive the same `SECRET_TOKEN`.
- The frontend uses `BACKEND_URL` for the Next.js backend rewrite and `NEXT_PUBLIC_SOCKET_URL` for Socket.IO.
- No real credentials, tokens, or storage secrets may be committed.
- Render Free services may sleep when idle; the first request can be slow.

---

### Task 1: Render service configuration

**Files:**
- Create: `render.yaml`

**Interfaces:**
- Produces two Render web services: `portal-ukm-api` and `portal-ukm-ws`.
- Both services require the deployer to enter `DATABASE_URL`/`SECRET_TOKEN` in the Render dashboard where marked `sync: false`.

- [ ] Add the FastAPI service with `pip install -r backend/requirements.txt` and `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`.
- [ ] Add the Socket.IO service rooted at `websocket-server` with `npm ci` and `npm start`.
- [ ] Add `/health` health checks and production `APP_ENV`.

### Task 2: Vercel environment template

**Files:**
- Create: `frontend/.env.example`

**Interfaces:**
- Documents `BACKEND_URL` and `NEXT_PUBLIC_SOCKET_URL` without real deployment credentials.

- [ ] Add local defaults matching the current services.
- [ ] Keep the database URL out of the frontend template.

### Task 3: Deployment documentation

**Files:**
- Create: `docs/deployment.md`
- Modify: `README.md`

**Interfaces:**
- Documents account setup, Supabase connection-string conversion to `postgresql+psycopg://`, Render service settings, Vercel root directory/environment settings, migration/seed commands, and smoke checks.

- [ ] Document the external account actions that cannot be performed by the local coding assistant.
- [ ] Document the single user-facing Vercel URL and internal service URLs.
- [ ] Link deployment documentation from `README.md`.

### Task 4: Verification

**Files:**
- No source changes.

- [ ] Parse `render.yaml` as YAML if a local YAML parser is available.
- [ ] Run the frontend production build.
- [ ] Run focused backend health/API tests.
- [ ] Report that external deployment remains pending until GitHub, Supabase, Render, and Vercel accounts are connected.
