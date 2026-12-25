# CHANGELOG

## UMP06 — Malay House 360 Admin Recovery, Stateless Auth & RBAC
- **Fixed**: Replaced process-local `Map` session store in `server/app.ts` with stateless HMAC-SHA256 signed expiring session tokens (`server/auth.ts`) verified across isolated serverless instances.
- **Added**: `GET /api/auth/session` endpoint, `HttpOnly` cookie session restoration with CSRF header/origin checks, and `jti` revocation on logout.
- **Added**: Centralized `src/shared/rbac.ts` permission matrix enforced on all `/api/admin/*`, `/api/reservations/:id/status`, and `/api/orders/:id/status` routes.
- **Changed**: `GET /api/admin/overview` now returns role-scoped projections (stripping unrelated payroll, PII, ledger, and audit data per role).
- **Changed**: Upgraded `AdminShell.tsx` with Management Login UI 2.0 (per-role loading, duplicate-submit lock, inline error/retry, session-expired banner, production auth tab, access-denied and 404 admin views), full `/admin/*` URL routing, and per-tab lazy loading (`AdminShell` chunk reduced from 546 KB to 32 KB raw).
- **Verified**: 19/19 automated auth, RBAC, CSRF, production-mode, and cross-instance serverless checks + E2E order smoke test + `compile_applet` + `lint_applet`.

## UMP05 — Premium Dynamic Experience & Performance
- Added responsive WebP images (18 variants), `CinematicHero` 2.0, `HeritageGallery` lightbox, `ScrollProgressBar`, 6-language homepage copy, SEO assets (`robots.txt`, `sitemap.xml`), and public cost stripping on `/api/bootstrap`.

## UMP04 — Vercel Recovery & Architecture Stabilization
- Split Express app (`server/app.ts`) for serverless entry (`server/vercel-entry.ts` -> `api/index.mjs`), added bundled fallback snapshot, error boundaries, server-side pricing/reservation validation, and `/api/health` + `/api/ready`.
