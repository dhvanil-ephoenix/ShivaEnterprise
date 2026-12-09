import type { Response } from 'express';

export const COOKIE_NAME = 'admin_jwt';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

// Only set when the admin frontend and this API live on different subdomains
// (e.g. shivaenterprise.example.com + api.example.com) — scopes the cookie to
// the shared parent domain so both hosts can see it. Undefined locally, where
// both apps run on plain "localhost" and cookies already ignore the port.
//
// Read lazily (per-call), not as a module-level constant: this file is
// imported as part of AppModule's module graph, which — under ESM import
// evaluation order — happens *before* AppModule's own class body runs
// ConfigModule.forRoot() and populates process.env from .env. A top-level
// `process.env.COOKIE_DOMAIN` read here would always see undefined.
export function getCookieDomain(): string | undefined {
  return process.env.COOKIE_DOMAIN || undefined;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
    domain: getCookieDomain(),
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { domain: getCookieDomain() });
}
