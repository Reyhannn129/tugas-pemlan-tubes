# Portal Visual Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menyelaraskan seluruh tampilan publik dan mahasiswa dengan referensi visual terang, organik, dan editorial tanpa mengubah alur atau URL.

**Architecture:** Pertahankan komponen React/Next.js yang ada. Pusatkan palette, surface, radius, typography, dan background treatment di `globals.css`, lalu ubah shell dan surface per halaman secara bertahap. Tidak ada dependency atau API baru.

**Tech Stack:** Next.js App Router, React, Tailwind v4, Motion, existing Lucide icons.

**Spec:** `docs/superpowers/specs/2026-12-27-portal-visual-redesign-design.md`

## Global Constraints

- URL dan label navigasi existing tetap.
- Tidak ada API atau dependency baru.
- Gunakan token warna `forest #173D32`, `teal #2FAFBC`, `sky #9ADCE2`, `coral #EF716A`, `mauve #B7788B`, `paper #F5FAF7`, `ink #17312C`, `muted #6E817B`.
- Pertahankan role-aware actions dan reduced-motion behavior.
- Verifikasi dengan Vitest, Next build, dan browser desktop/mobile.

---

### Task 1: Global visual tokens and primitives

**Files:**
- Modify: `frontend/app/globals.css`
- Test: `frontend` build output and browser visual smoke

**Interfaces:**
- Produces CSS variables consumed by every existing component: `--bg`, `--surface`, `--surface-raised`, `--surface-muted`, `--line`, `--line-strong`, `--text`, `--muted`, `--accent`, `--accent-strong`, `--accent-ink`, `--danger`, `--warning`.

- [ ] Update root and light theme tokens to the approved palette, keeping fallback contrast values.
- [ ] Update `.surface`, `.surface-raised`, `.surface-glow`, `.agenda-card`, `.hero-grid`, `.eyebrow`, and focus styles to use the new light editorial treatment.
- [ ] Add only reusable utility classes needed by later surfaces: organic accent field, teal/coral rule, and paper section background.
- [ ] Preserve `prefers-reduced-motion` rules.
- [ ] Run `cd frontend && npm.cmd run build`; expected: successful Next build.

### Task 2: Portal shell and navigation

**Files:**
- Modify: `frontend/components/portal-shell.jsx`
- Test: browser `/ssr`, `/login`, `/manage` role visibility

**Interfaces:**
- Consumes global CSS tokens from Task 1.
- Preserves `PortalShell({ children, mode })` and role-aware `Kelola` link.

- [ ] Replace dark translucent header treatment with paper/white header, forest wordmark, thin border, and teal primary browse action.
- [ ] Preserve all existing navigation links, authentication state, and logout behavior.
- [ ] Keep desktop navigation single-line and make mobile header readable without changing routes.
- [ ] Verify student and UKM admin see the correct links in browser.

### Task 3: Agenda discovery redesign

**Files:**
- Modify: `frontend/components/portal-dashboard.jsx`
- Modify: `frontend/components/student-actions.jsx` only for visual classes if needed
- Test: existing frontend tests plus browser `/ssr` and `/csr`

**Interfaces:**
- Preserve `PortalDashboard({ data, mode, errorMessage, loading })`.
- Preserve `EventAction` and `RecruitmentAction` role behavior.

- [ ] Recompose the first viewport into an airy asymmetric hero with campus activity copy, metrics, and a visual accent field.
- [ ] Restyle event and recruitment cards using paper surfaces, colored type accents, consistent media/frame spacing, and less nested chrome.
- [ ] Preserve search, filters, favorites, quota information, live panel, loading, fallback, and error states.
- [ ] Keep student buttons as registration/application actions and manager buttons as management deep links.
- [ ] Verify `/ssr` and `/csr` at desktop and 390px viewport.

### Task 4: Event and recruitment detail surfaces

**Files:**
- Modify: `frontend/app/events/[eventId]/page.js`
- Modify: `frontend/app/recruitments/[recruitmentId]/page.js`
- Test: browser detail routes with student and UKM admin sessions

**Interfaces:**
- Preserve existing data fetches, submit handlers, and role-aware actions.

- [ ] Rebuild event detail as a light split layout with title, metadata strip, quota, and action area.
- [ ] Rebuild recruitment detail as a light editorial application layout with division and motivation fields.
- [ ] Preserve the current no-document-upload behavior.
- [ ] Preserve inline loading, error, success, and role-specific management links.
- [ ] Verify the student can still register/apply and the manager sees management actions without calling student endpoints.

### Task 5: Authentication surfaces

**Files:**
- Modify: `frontend/app/login/page.js`
- Modify: `frontend/app/register/page.js`
- Test: existing auth tests and browser login/register

**Interfaces:**
- Preserve form field names, `useSession`, submit behavior, route redirects, and validation.

- [ ] Add the reference-inspired two-column desktop composition: paper form surface plus forest/teal/coral visual field.
- [ ] Collapse cleanly to one column on mobile.
- [ ] Preserve readable labels, error alerts, focus rings, and button contrast.
- [ ] Verify valid login, invalid login error, and registration navigation.

### Task 6: Student account surfaces

**Files:**
- Modify: `frontend/app/applications/page.js`
- Modify: `frontend/app/notifications/page.js`
- Modify: `frontend/app/profile/page.js`
- Test: existing frontend tests and browser authenticated flows

**Interfaces:**
- Preserve current API calls, loading/error/empty states, and form submit behavior.

- [ ] Apply the same paper/forest/teal visual system to application status cards, notification rows, and profile/password forms.
- [ ] Use coral only for errors/destructive actions and teal for active/positive states.
- [ ] Preserve empty states and avoid adding unsupported data.
- [ ] Verify all three pages at desktop and mobile widths.

### Task 7: Visual verification and cleanup

**Files:**
- Modify only files required by verification findings.
- Test: frontend tests, Next build, browser desktop/mobile smoke

- [ ] Run all existing frontend Vitest tests.
- [ ] Run `cd frontend && npm.cmd run build`.
- [ ] Open `/ssr`, `/csr`, `/login`, `/register`, `/events/[id]`, `/recruitments/[id]`, `/applications`, `/notifications`, `/profile`, and `/manage` in browser.
- [ ] Verify mobile viewport for `/ssr`, `/login`, `/applications`, and `/profile`.
- [ ] Check no console errors, no broken role actions, and no contrast regressions.
- [ ] Remove unused classes/imports introduced by the redesign.
