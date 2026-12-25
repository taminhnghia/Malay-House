import crypto from 'node:crypto';
import type express from 'express';
import type { Role } from '../src/shared/types.ts';

export const SESSION_COOKIE_NAME = 'mh_session';
export const SESSION_ISSUER = 'malay-house-360';
export const SESSION_AUDIENCE = 'malay-house-api';
export const DEMO_SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export type AppMode = 'demo' | 'production';

export function resolveAppMode(): { mode: AppMode; valid: boolean } {
  const raw = (process.env.APP_MODE || 'demo').trim().toLowerCase();
  if (raw === 'demo' || raw === '') return { mode: 'demo', valid: true };
  if (raw === 'production') return { mode: 'production', valid: true };
  // Invalid APP_MODE fails securely to production restrictions
  return { mode: 'production', valid: false };
}

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);
let warnedMissingSecret = false;

function getSigningKey(): Buffer {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
    if (isServerless) {
      console.warn(
        '[Auth] SESSION_SECRET is not set (or too short). Falling back to a process-local random key; sessions will NOT verify across separate serverless instances until SESSION_SECRET is configured.'
      );
    }
  }
  return EPHEMERAL_FALLBACK_KEY;
}

export function isSessionSigningConfigured(): boolean {
  const envSecret = process.env.SESSION_SECRET?.trim();
  return Boolean(envSecret && envSecret.length >= 16);
}

export interface SignedSessionClaims {
  sub: string;
  name: string;
  email: string;
  role: Role;
  branchId?: string;
  customerId?: string;
  iss: string;
  aud: string;
  mode: AppMode;
  iat: number;
  exp: number;
  jti: string;
}

export interface SessionActor {
  id: string;
  name: string;
  email: string;
  role: Role;
  branchId?: string;
  customerId?: string;
  jti?: string;
  exp?: number;
  mode?: AppMode;
  authSource: 'bearer' | 'cookie' | 'guest';
}

const revokedJtis = new Map<string, number>();

function pruneRevoked() {
  const now = Math.floor(Date.now() / 1000);
  if (revokedJtis.size < 200) return;
  for (const [jti, exp] of revokedJtis.entries()) {
    if (exp <= now) revokedJtis.delete(jti);
  }
}

export function revokeSessionToken(jti: string | undefined, exp: number | undefined) {
  if (!jti) return;
  pruneRevoked();
  revokedJtis.set(jti, exp || Math.floor(Date.now() / 1000) + DEMO_SESSION_TTL_SECONDS);
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signPayload(encodedPayload: string, secretOverride?: string): string {
  const key = secretOverride
    ? crypto.createHash('sha256').update(secretOverride).digest()
    : getSigningKey();
  return crypto.createHmac('sha256', key).update(encodedPayload).digest('base64url');
}

export function createSignedSession(
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
    branchId?: string;
    customerId?: string;
  },
  opts?: { mode?: AppMode; ttlSeconds?: number }
): { token: string; claims: SignedSessionClaims } {
  const now = Math.floor(Date.now() / 1000);
  const mode = opts?.mode ?? resolveAppMode().mode;
  const ttl = opts?.ttlSeconds ?? DEMO_SESSION_TTL_SECONDS;
  const claims: SignedSessionClaims = {
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    branchId: user.branchId,
    customerId: user.customerId,
    iss: SESSION_ISSUER,
    aud: SESSION_AUDIENCE,
    mode,
    iat: now,
    exp: now + ttl,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const encoded = base64UrlEncode(JSON.stringify(claims));
  const signature = signPayload(encoded);
  return { token: `mh1.${encoded}.${signature}`, claims };
}

export type VerifyResult =
  | { ok: true; claims: SignedSessionClaims }
  | { ok: false; reason: 'malformed' | 'invalid_signature' | 'expired' | 'invalid_claims' | 'mode_mismatch' | 'revoked' };

export function verifySignedSession(token: string, expectedMode: AppMode = resolveAppMode().mode): VerifyResult {
  if (!token || typeof token !== 'string') return { ok: false, reason: 'malformed' };
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'mh1') return { ok: false, reason: 'malformed' };

  const [, encoded, providedSig] = parts;
  if (!encoded || !providedSig) return { ok: false, reason: 'malformed' };

  const expectedSig = signPayload(encoded);
  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { ok: false, reason: 'invalid_signature' };
  }

  let claims: SignedSessionClaims;
  try {
    claims = JSON.parse(base64UrlDecode(encoded)) as SignedSessionClaims;
  } catch {
    return { ok: false, reason: 'malformed' };
  }

  if (
    !claims ||
    typeof claims.sub !== 'string' ||
    typeof claims.role !== 'string' ||
    claims.iss !== SESSION_ISSUER ||
    claims.aud !== SESSION_AUDIENCE ||
    typeof claims.exp !== 'number' ||
    typeof claims.iat !== 'number'
  ) {
    return { ok: false, reason: 'invalid_claims' };
  }

  if (claims.mode !== expectedMode) {
    return { ok: false, reason: 'mode_mismatch' };
  }

  const now = Math.floor(Date.now() / 1000);
  if (claims.exp <= now) {
    return { ok: false, reason: 'expired' };
  }

  if (claims.jti && revokedJtis.has(claims.jti)) {
    return { ok: false, reason: 'revoked' };
  }

  return { ok: true, claims };
}

function parseCookies(headerValue: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headerValue) return out;
  for (const part of headerValue.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function extractAuthToken(req: express.Request): { token: string | null; source: 'bearer' | 'cookie' | 'none' } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, source: 'bearer' };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return { token: null, source: 'none' };
}

function isHttpsRequest(req: express.Request): boolean {
  if (process.env.VERCEL || process.env.APP_MODE === 'production') return true;
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  if (typeof proto === 'string' && proto.split(',')[0].trim() === 'https') return true;
  return false;
}

export function setSessionCookie(req: express.Request, res: express.Response, token: string, maxAgeSec: number) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: express.Request, res: express.Response) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function isCsrfSafeForCookieAuth(req: express.Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;

  // Custom request header cannot be sent cross-origin without CORS preflight
  if (req.headers['x-requested-with'] === 'MalayHouseClient') return true;

  const host = (typeof req.headers['x-forwarded-host'] === 'string'
    ? req.headers['x-forwarded-host'].split(',')[0].trim()
    : req.headers.host || '').toLowerCase();
  if (!host) return false;

  const origin = req.headers.origin;
  if (typeof origin === 'string') {
    try {
      return new URL(origin).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.referer;
  if (typeof referer === 'string') {
    try {
      return new URL(referer).host.toLowerCase() === host;
    } catch {
      return false;
    }
  }

  return false;
}
