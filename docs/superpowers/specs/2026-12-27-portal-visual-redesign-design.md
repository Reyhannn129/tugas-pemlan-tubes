# Portal Visual Redesign Design

## Goal

Menyelaraskan seluruh tampilan publik dan mahasiswa dengan referensi visual yang diberikan tanpa mengubah URL, alur autentikasi, kontrak API, atau izin role.

## Design Read

Portal aktivitas kampus untuk mahasiswa dan pengurus, dengan bahasa visual editorial-kampus yang terang, organik, lapang, dan modern.

## Visual Direction

- Theme: pristine light mode dengan forest header dan surface paper.
- Palette: `--forest: #173D32`, `--teal: #2FAFBC`, `--sky: #9ADCE2`, `--coral: #EF716A`, `--mauve: #B7788B`, `--paper: #F5FAF7`, `--ink: #17312C`, `--muted: #6E817B`.
- Typography: existing Geist sans remains; display scale and line-height become more editorial, without adding a new font dependency.
- Shape system: cards and panels use one soft radius family around 20px; buttons and inputs use 12px; status chips use full pills only when semantic.
- Material: open paper surfaces, thin cool borders, restrained tinted shadows, large image/visual frames, organic background arcs.
- Motion: existing Motion animations remain; add only short entrance/hover transitions and preserve reduced-motion behavior.

## Information Architecture

Preserve all existing routes and labels:

- `/ssr`, `/csr`: agenda discovery
- `/events/[eventId]`: event detail and student registration
- `/recruitments/[recruitmentId]`: recruitment detail and student application
- `/login`, `/register`: auth
- `/applications`: student application status
- `/notifications`: notification inbox
- `/profile`: account profile
- `/manage`: existing management surface outside this batch

## Surface Changes

### Shell

Use a white/paper header with a forest wordmark treatment, a light nav container, teal primary action, and a quiet footer. Preserve role-aware `Kelola` visibility.

### Agenda

Replace dark green card treatment with an airy editorial layout: one featured agenda block, asymmetric metrics, clear event/recruitment type distinction, colored vertical/organic accents, and readable cards. Preserve favorite, filter, search, registration, and management actions.

### Detail Pages

Use a split information hierarchy: title and description first, metadata in a clean strip, action area with role-aware action, and no nested heavy panels. Preserve registration/application behavior.

### Auth and Account Pages

Use a two-column desktop form layout with a soft illustrated/abstract color field and a compact white form surface. On mobile, collapse to one column. Preserve field names, validation, and navigation.

### Applications, Notifications, Profile

Use consistent paper surfaces, forest headings, teal active states, coral only for destructive/error states, and generous section rhythm. Preserve empty/loading/error states.

## Constraints

- No new third-party dependency.
- No URL changes.
- No API changes.
- No copy rewrite beyond visual labels required for clarity.
- Keep accessible focus states and role-specific actions.
- Verify desktop and mobile browser surfaces after the final edit.
