# Git and Project Structure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Initialize the project repository and create the approved full-stack folder structure with safe environment configuration.

**Architecture:** The repository will separate `frontend/`, `backend/`, `websocket-server/`, `database/migrations/`, `docs/`, and `logs/`. Backend Python packages will follow the approved `presentation`, `business_logic`, `data_access`, `models`, `schemas`, `api`, `audit_log`, `ai_evaluator`, and `retry_fallback` boundaries.

**Tech Stack:** Git, Python package layout, FastAPI project dependencies, Next.js project directory placeholder, Node.js WebSocket directory placeholder, PostgreSQL/Alembic directory placeholder, `.env` configuration.

**Spec:** `docs/superpowers/specs/2026-12-26-portal-event-ukm-design.md`

## Global Constraints

- `.gitignore` must contain `.venv/`, `__pycache__/`, `*.pyc`, `.env`, `node_modules/`, `dist/`, and `build/`.
- `.env.example` contains variable names but no real secrets.
- `.env` remains local and untracked.
- The configuration reader may read `SECRET_TOKEN` but must never print it.
- No password, access token, or secret may be written to logs.
- Python package directories use `__init__.py`; empty non-Python directories use `.gitkeep` only where Git tracking requires it.
- Commits use the eval `commit` namespace, not `git add` or `git commit`.

---

### Task 1: Initialize Git baseline

**Files:**
- Create: `.gitignore`
- Create: `.env.example`
- Create: `.env` (local-only, excluded from Git)
- Create: `README.md`
- Create: `docs/superpowers/plans/2026-12-26-git-structure.md`

**Interfaces:**
- Produces the initial repository on branch `main`.
- Produces the environment contract consumed by `backend/config.py`.

- [ ] **Step 1: Initialize the repository**

Run `git init -b main` from the project root. Do not commit yet.

- [ ] **Step 2: Add ignore and environment files**

`.gitignore` must contain:

```gitignore
.venv/
__pycache__/
*.pyc
.env
node_modules/
dist/
build/
```

`.env.example` must document:

```dotenv
APP_ENV=development
SECRET_TOKEN=replace-with-local-secret
DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/ukm_portal
```

`.env` may use the same development values locally, but it must stay ignored.

- [ ] **Step 3: Write the root README**

Document the project title, current stage, planned services, local setup prerequisites, and the fact that `.env` is never committed.

- [ ] **Step 4: Create the initial commit**

Use the eval `commit` namespace to commit the baseline with subject `chore: initialize UKM portal repository` on `main`.

---

### Task 2: Create the required structure

**Files:**
- Create: `frontend/.gitkeep`
- Create: `backend/main.py`
- Create: `backend/config.py`
- Create: `backend/requirements.txt`
- Create: `backend/presentation/__init__.py`
- Create: `backend/presentation/routes.py`
- Create: `backend/presentation/handlers.py`
- Create: `backend/business_logic/__init__.py`
- Create: `backend/business_logic/service.py`
- Create: `backend/business_logic/exceptions.py`
- Create: `backend/data_access/__init__.py`
- Create: `backend/data_access/repository.py`
- Create: `backend/models/__init__.py`
- Create: `backend/schemas/__init__.py`
- Create: `backend/api/__init__.py`
- Create: `backend/audit_log/__init__.py`
- Create: `backend/ai_evaluator/__init__.py`
- Create: `backend/retry_fallback/__init__.py`
- Create: `backend/tests/__init__.py`
- Create: `websocket-server/.gitkeep`
- Create: `database/migrations/.gitkeep`
- Create: `docs/README.md`
- Create: `logs/.gitkeep`

**Interfaces:**
- `backend/main.py` exposes a FastAPI app named `app`.
- `backend/config.py` exposes `get_secret_token() -> str` and never prints the value.
- Empty layer modules are importable without implementing future business behavior.

- [ ] **Step 1: Create Python package markers and directory markers**

Create `__init__.py` in every Python package listed above. Create `.gitkeep` only in directories that otherwise have no tracked file.

- [ ] **Step 2: Add the minimal FastAPI entrypoint**

`backend/main.py` imports `FastAPI`, creates `app = FastAPI(title="Portal Event dan Open Recruitment UKM")`, and exposes `GET /health` returning `{"status": "ok"}`.

- [ ] **Step 3: Add the environment reader**

`backend/config.py` loads dotenv values and implements:

```python
def get_secret_token() -> str:
    token = os.getenv("SECRET_TOKEN")
    if not token:
        raise RuntimeError("SECRET_TOKEN is not configured")
    return token
```

The function must return the value and must not call `print`, logging, or exception formatting with the secret.

- [ ] **Step 4: Add layer skeletons**

Create route, handler, service, exception, repository, and dependency package files with module docstrings only. Do not add fake endpoints or business logic in this stage.

- [ ] **Step 5: Add backend dependencies**

`backend/requirements.txt` lists FastAPI, Uvicorn, Pydantic, SQLAlchemy, Alembic, python-dotenv, psycopg, and Pytest with compatible lower bounds.

- [ ] **Step 6: Commit the structure baseline**

Use the eval `commit` namespace with subject `chore: add full-stack project structure`.

---

### Task 3: Demonstrate the required branch workflow

**Files:**
- Modify: `backend/audit_log/__init__.py`

**Interfaces:**
- The branch `feat/audit-log` exists and contains a structural audit-log package marker.

- [ ] **Step 1: Create the feature branch**

Run `git switch -c feat/audit-log`.

- [ ] **Step 2: Add the branch marker**

Add a module docstring stating that the package owns request audit tracking and permanent audit-log persistence. This is a package boundary, not an implementation.

- [ ] **Step 3: Commit the feature branch**

Use the eval `commit` namespace with subject `chore: reserve audit log package`.

- [ ] **Step 4: Merge without fast-forward**

Switch to `main` and run `git merge --no-ff feat/audit-log -m "merge: add audit log package boundary"`.

- [ ] **Step 5: Tag the baseline**

Create tag `v1.0.0` after the non-fast-forward merge.

- [ ] **Step 6: Create separate future branches**

Create and return to `main` after creating branches for `feat/database`, `feat/rest-api`, `feat/frontend`, `feat/websocket`, and `docs/testing-ci`.

---

### Task 4: Verify the stage

- [ ] **Step 1: Verify the tree**

Check that every directory and file listed in Task 2 exists.

- [ ] **Step 2: Verify ignore behavior**

Confirm `.env` is ignored and `.env.example` is not ignored.

- [ ] **Step 3: Verify secret handling**

Run a one-shot Python command with `SECRET_TOKEN=stage2-check` that imports `get_secret_token()` and asserts the returned value. Capture stdout and assert it is empty; the token must not be printed.

- [ ] **Step 4: Verify Git history**

Check that `main` contains the initial commit, the non-fast-forward merge commit, and tag `v1.0.0`; check that `feat/audit-log` remains available.

- [ ] **Step 5: Remove throwaway verification artifacts**

Do not retain temporary scripts or captured output files.
