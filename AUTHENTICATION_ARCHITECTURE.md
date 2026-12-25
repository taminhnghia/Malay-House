# AUTHENTICATION ARCHITECTURE — MALAY HOUSE 360

## 1. Environment Modes
- `APP_MODE=demo` (default when unset): Enables stateless HMAC-SHA256 signed demo sessions for the 6 demo roles (`owner`, `general_manager`, `cashier`, `chef`, `accountant`, `consulting_partner`).
- `APP_MODE=production`: Disables `POST /api/auth/demo-login` (`403`) and rejects any token minted in `demo` mode (`401 MODE_MISMATCH`). Requires durable identity provisioning via Supabase Auth.
- Any invalid `APP_MODE` value fails securely to `production` restrictions.

## 2. Token Format & Verification (`/server/auth.ts`)
- Format: `mh1.<base64url(JSON claims)>.<base64url(HMAC-SHA256)>`
- Claims: `sub`, `name`, `email`, `role`, `branchId`, `customerId`, `iss` (`malay-house-360`), `aud` (`malay-house-api`), `mode`, `iat`, `exp` (8 hours TTL), `jti`.
- Constant-time signature verification via `crypto.timingSafeEqual`.
- Signing key source: `SHA-256(process.env.SESSION_SECRET)` when configured (`>= 16` chars). In single-instance local dev without `SESSION_SECRET`, a random 32-byte in-memory key is generated at startup (never hardcoded).

## 3. Transport & CSRF Protection
- **Client memory**: Bearer token is held in JS memory only (`src/lib/api.ts`), never written to `localStorage` or `sessionStorage`.
- **Browser refresh**: `HttpOnly` cookie (`mh_session`) is issued with `Secure; SameSite=None; Partitioned` on HTTPS/Vercel (`HttpOnly; SameSite=Lax` on plain HTTP localhost).
- **CSRF defense**: Mutating requests authenticated solely by cookie must provide `X-Requested-With: MalayHouseClient` or a matching same-host `Origin`/`Referer`.

## 4. Production Path (Supabase Auth)
When moving to durable multi-user operations:
1. Provision Supabase PostgreSQL + Supabase Auth using `supabase/migrations/001_initial_schema.sql`.
2. Set `APP_MODE=production`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` on Vercel.
3. Map authenticated Supabase user IDs to durable role & branch assignment tables and enable SMTP password recovery in Supabase.
