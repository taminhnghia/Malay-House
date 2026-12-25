# Vercel Recovery & Architecture Stabilization Report

## 1. Confirmed Root Causes

1. **Custom `manualChunks` caused eager Recharts preload on `/`**:
   - Evidence from prior `dist/index.html`:
     `<link rel="modulepreload" crossorigin href="/assets/vendor-charts-BABToWV2.js">` (471 KB) was injected into the root homepage HTML alongside `rolldown-runtime` (`vite@8.3.0`), risking circular chunk initialization issues with React 19 and bloating initial page load.
   - **Fix**: Reverted `vite.config.ts` to Vite's default chunk splitting while preserving `React.lazy` route-level splitting.

2. **Public website hard-blocked on `/api/bootstrap`**:
   - Evidence from prior `src/App.tsx`: `if (loadingBootstrap && !bootstrap) return <PageLoader full />;` and `if (!bootstrap) return <RetryScreen />;`. Whenever `/api/bootstrap` failed, returned HTML, 404, or timed out on Vercel (including earlier deployments without `vercel.json` / `api/index.mjs`), the public homepage refused to render.
   - **Fix**: Added bundled public content snapshot (`src/data/publicFallback.ts`) so the full Malay House website renders instantly with zero backend dependency, refreshing silently from `/api/bootstrap` with timeout, retry, cache, and honest offline status banner.

3. **Serverless routing & read-only filesystem incompatibility**:
   - Original deployment lacked `vercel.json`, lacked a bundled serverless Express entry point (`api/index.mjs`), and wrote directly to `data/malay-house-db.json` (read-only on Vercel).
   - **Fix**: Added `vercel.json` (framework `vite`, `/api/(.*)` -> `/api/index.mjs`, non-greedy SPA fallback excluding static assets, `no-cache` on `index.html`, security headers), bundled `api/index.mjs` via `esbuild`, and switched `server/db.ts` to `/tmp` + in-memory fallback on serverless hosts.

4. **Missing React Error Boundaries & session/API hardening**:
   - Added root, route, and admin `ErrorBoundary` (`src/components/ui/ErrorBoundary.tsx`) with Malay House branding and chunk-load recovery.
   - Moved bearer token storage from `localStorage` into JS memory (`src/lib/api.ts`).
   - Added strict JSON 404 & global JSON error handlers on `/api/*`.

## 2. Database Limitation Note (Demo Mode on Vercel)

On Vercel Serverless Functions, `/tmp` storage is ephemeral and may reset across cold starts. The app therefore clearly operates in **Demo Mode** until connected to durable Supabase PostgreSQL storage (`supabase/migrations/001_initial_schema.sql`).

## 3. Verification Requirement

Live browser verification on `https://malay-house.vercel.app/` requires pushing these commits to `https://github.com/taminhnghia/Malay-House.git` and triggering a Vercel redeploy, as this workspace has no Vercel/GitHub deployment credentials.
