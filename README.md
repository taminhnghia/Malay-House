# Malay House & Malay House 360

Modern Malaysian Heritage Restaurant Website, Digital Dining Commerce, and RBAC Restaurant Operating System (`React 19`, `Vite 8`, `TypeScript`, `Express`, `Tailwind CSS v4`).

## Quick Start

```bash
npm install
npm run dev      # Runs Express + Vite middleware on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Builds dist/ SPA + api/index.mjs Vercel serverless handler
```

## Architecture

- **Public Website (`/`)**: Always renders immediately using a bundled public content snapshot (`src/data/publicFallback.ts`) and silently refreshes from `/api/bootstrap` with timeout, retry, and cache fallback.
- **Management OS (`/admin`)**: Lazy-loaded separately so restaurant visitors never download `recharts` or administrative modules.
- **Server API (`server/app.ts`)**: Shared Express router mounted by `server.ts` (local/Cloud Run) and bundled into `api/index.mjs` (Vercel serverless).
- **Persistence**:
  - **Demo Mode (`APP_MODE=demo`, default)**: Atomic JSON persistence locally (`data/malay-house-db.json`), or `/tmp/malay-house-data/malay-house-db.json` with in-memory fallback on serverless hosts.
  - **Production Mode (`APP_MODE=production`)**: Disables demo login & demo reset; ready for Supabase PostgreSQL migration (`supabase/migrations/001_initial_schema.sql`).

## Health & Diagnostics

- `GET /api/health` — Runtime, mode, database durability flag, and boolean integration readiness (no secrets exposed).
- `GET /api/ready` — Readiness probe verifying seeded branches and menu data.
- Unknown `/api/*` routes return JSON `404`.
