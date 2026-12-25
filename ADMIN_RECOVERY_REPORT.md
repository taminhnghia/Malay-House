# MALAY HOUSE 360 — ADMIN RECOVERY REPORT (UMP06)

## 1. Confirmed Root Cause
Live checks against `https://malay-house.vercel.app/` confirmed **three** simultaneous issues:
1. **Live Vercel Backend `404 NOT_FOUND`**: `GET /api/health`, `GET /api/bootstrap`, and `GET /api/index.mjs` all returned `HTTP 404 (x-vercel-error: NOT_FOUND)` because Vercel did not discover the generated `.mjs` bundle and `vercel.json` rewrote `/api/(.*)` to `/api/index.mjs`. Fixed by switching to a committed ESM serverless entry `/api/index.js` (`package.json` build updated) and rewriting `/api/(.*)` → `/api/index`.
2. **Live Vercel `/images/*.webp` Rewritten to HTML**: `GET /images/hero-1280.webp` returned `content-type: text/html; charset=utf-8` because `images/` and `sitemap\.xml` were missing from the SPA fallback exclusion in `vercel.json`. Fixed by adding both to the negative lookahead.
3. **Outdated Deployment + Process-Local Sessions**: The screenshot from `malay-house.vercel.app/admin` still shows the pre-UMP06 login UI (`Protected Workspace · Demo RBAC Access`), which used a process-local `Map` (`const sessions = new Map()`) in `server/app.ts` that fails across serverless instances.

Secondary causes identified in the source review:
- `src/components/admin/AdminShell.tsx` had no per-role loading state, duplicate-submit guard, inline error banner, retry button, or session-expired / forbidden / backend-unavailable states.
- `GET /api/admin/overview` returned the entire `AppDatabase` to every authenticated staff role without scoping.
- `/admin/*` URLs were not synced with browser history, unknown `/admin/*` paths fell back to the default view, and all admin workspaces were eagerly imported into `AdminShell`.

## 2. Recovery Implemented
1. **Stateless Signed Serverless Sessions (`/server/auth.ts`)**
   - Replaced the process-local `Map` with HMAC-SHA256 signed expiring session tokens (`mh1.<payload>.<signature>`) validated with `crypto.timingSafeEqual`.
   - Validates format, signature, expiration (8h demo TTL), issuer (`malay-house-360`), audience (`malay-house-api`), and environment mode (`demo` vs `production`).
   - Supports both `Authorization: Bearer` tokens (JS memory only) and `HttpOnly` session cookies (`mh_session`) for browser-refresh restoration.
   - Cookie-authenticated mutations require either `X-Requested-With: MalayHouseClient` or same-host `Origin`/`Referer`.
   - Zero hardcoded secrets: reads `process.env.SESSION_SECRET` with a random 32-byte ephemeral fallback for single-instance local development.

2. **Centralized RBAC & Scoped Projections (`/src/shared/rbac.ts`, `/server/app.ts`)**
   - Enforced granular permissions across `/api/admin/*`, `/api/reservations/:id/status`, and `/api/orders/:id/status`.
   - `GET /api/admin/overview` returns role-scoped database projections (e.g., `chef` receives empty `employees`, `customers`, `accounts`, `journalEntries`, and `auditLogs`).
   - Added `GET /api/auth/session` to verify/restore active sessions and return machine-readable auth codes (`NO_SESSION`, `SESSION_EXPIRED`, `SESSION_REVOKED`, `INVALID_SESSION`, `MODE_MISMATCH`).
   - Invalid `APP_MODE` values fail safe to `production` mode, disabling demo login and rejecting demo-signed tokens.

3. **Management Login UI 2.0 & Protected `/admin/*` Routing (`/src/components/admin/AdminShell.tsx`)**
   - Added per-role loading indicator, duplicate-submit lock, inline error + retry, session-expired banner, access-denied view, unknown `/admin/*` 404 view, backend-unavailable card, and persistent Logout controls.
   - Mapped 22 `/admin/*` routes cleanly to workspace tabs with browser history, direct entry, and refresh support.
   - Lazy-loaded all 8 admin workspace modules individually (`AdminShell-*.js` reduced from **546 KB** to **32 KB** raw; Recharts loads only on chart views).

## 3. Verified Test Results
Automated suite executed locally against `http://localhost:3000` and isolated Node processes importing `./api/index.mjs`:
- **19 / 19 PASSED** (`T01–T06`, `T07` cross-instance Lambda A -> B verification, `T08a/b` cookie restore & CSRF rejection, `T10` logout + `jti` revocation, `T11` expired token `401`, `T12a/b` invalid/tampered signature `401`, `T13` unauthorized RBAC mutation `403`, `T14` unauthenticated `401`, `T15` production mode isolation `403`/`401`, `T18` role-scoped projections, `T19` safe `/api/health`, `PUB` stripped public costs).
- **E2E Order Smoke Test PASSED**: `POST /api/orders` -> `201`, `stockDeducted: true`, `journalPosted: true`, `kdsTickets: 1`, `journalEntries: 2`, `balanced: true`.
- **Build & Type Check PASSED**: `compile_applet` (`dist/` + `api/index.mjs` 189 KB) and `lint_applet` (`tsc --noEmit`).

## 4. Pending Live Deployment Verification (`T20`)
This workspace does not have GitHub push or Vercel CLI credentials. To complete `T20` on `https://malay-house.vercel.app/`:
1. Push these changes to `https://github.com/taminhnghia/Malay-House`.
2. Add a strong random `SESSION_SECRET` (minimum 16 characters, recommended 32+ bytes) in **Vercel → Project Settings → Environment Variables** so all serverless instances share the same signing key across cold starts.
3. Redeploy on Vercel and verify role selection on `/admin` and direct refresh on `/admin/pos`, `/admin/kitchen`, and `/admin/finance`.
