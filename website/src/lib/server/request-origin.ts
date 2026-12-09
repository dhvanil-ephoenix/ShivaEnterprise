import { headers } from 'next/headers';
import { siteConfig } from '@/config/site.config';

export async function getRequestOrigin(): Promise<string> {
  return originFromHeaders(await headers());
}

export function originFromHeaders(incoming: Headers, fallback?: string): string {
  const host = incoming.get('host');
  if (!host || !/^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::\d{1,5})?$/i.test(host)) {
    return fallback ?? siteConfig.siteUrl;
  }
  const local = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::|$)/i.test(host);
  const protocol = local && incoming.get('x-forwarded-proto') !== 'https' ? 'http' : 'https';
  return new URL(`${protocol}://${host}`).origin;
}
