import type { NextRequest } from 'next/server';
import { after } from 'next/server';
import { isSameOriginAdminRequest } from '@/lib/admin-request-origin';
import { scheduleCatalogRefresh } from '@/lib/catalog-revalidation';
import { getGraphqlUpstream, sessionCookieName } from '@/lib/graphql-upstream.mjs';

export async function POST(request: NextRequest) {
  if (!isSameOriginAdminRequest(request.headers, request.nextUrl)) {
    return new Response(null, { status: 403 });
  }
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return new Response(null, { status: 415 });
  }

  const headers = new Headers({ 'content-type': 'application/json' });
  const session = request.cookies.get(sessionCookieName);
  if (session) headers.set('cookie', `${sessionCookieName}=${encodeURIComponent(session.value)}`);

  const body = await request.text();
  let upstream: Response;
  try {
    upstream = await fetch(getGraphqlUpstream(), {
      method: 'POST',
      headers,
      body,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(30_000)
    });
  } catch {
    return Response.json(
      { errors: [{ message: 'The admin backend is temporarily unavailable.' }] },
      { status: 503, headers: { 'cache-control': 'private, no-store' } }
    );
  }

  const responseHeaders = new Headers({
    'content-type': upstream.headers.get('content-type') ?? 'application/json',
    'cache-control': 'private, no-store'
  });
  if (session && upstream.ok && upstream.headers.get('x-catalog-refresh-owner') !== 'backend') {
    scheduleCatalogRefresh(body, upstream, after);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    if (cookie.startsWith(`${sessionCookieName}=`)) {
      // Login, organization switches and logout must all use the admin host.
      responseHeaders.append('set-cookie', cookie.replace(/;\s*Domain=[^;]*/gi, ''));
    }
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}
