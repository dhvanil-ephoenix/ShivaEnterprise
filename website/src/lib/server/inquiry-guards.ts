import 'server-only';

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ENTRIES = 10000;
const rateLimits = new Map<string, { count: number; resetAt: number; }>();

function makeRoom<T>(entries: Map<string, T>, expired: (value: T) => boolean): boolean {
  if (entries.size < MAX_ENTRIES) return true;
  const oldestKey = entries.keys().next().value;
  if (oldestKey === undefined || !expired(entries.get(oldestKey)!)) return false;
  entries.delete(oldestKey);
  return true;
}

/** Per-process protection. Use a shared store when deploying multiple instances. */
export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = rateLimits.get(ip);
  if (!bucket || bucket.resetAt <= now) {
    if (bucket) rateLimits.delete(ip);
    if (!makeRoom(rateLimits, (entry) => entry.resetAt <= now)) return false;
    rateLimits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX) return false;
  bucket.count += 1;
  return true;
}

export function requestIp(headers: Headers): string {
  // These headers must be overwritten by the trusted production proxy.
  return headers.get('x-forwarded-for')?.split(',')[0].trim()
    || headers.get('x-real-ip') || 'unknown-client';
}
