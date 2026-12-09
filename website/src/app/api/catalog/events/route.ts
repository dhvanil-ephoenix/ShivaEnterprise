import { catalogApiUrl, organizationSlug } from '@/config/server';

export const dynamic = 'force-dynamic';

function closeStream() {
  // HTTP 204 tells EventSource to stop its own rapid reconnect loop.
  // CatalogProvider retries on its regular refresh schedule.
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const params = new URLSearchParams({ org: organizationSlug });
  const backend = new AbortController();
  const signal = AbortSignal.any([request.signal, backend.signal]);
  const timeout = setTimeout(() => backend.abort(), 8_000);
  try {
    const upstream = await fetch(`${catalogApiUrl}/api/catalog/events?${params}`, {
      headers: { Accept: 'text/event-stream' }, cache: 'no-store', signal
    });
    if (!upstream.ok || !upstream.body || !upstream.headers.get('content-type')?.startsWith('text/event-stream')) {
      await upstream.body?.cancel();
      return closeStream();
    }
    return new Response(upstream.body, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no'
      }
    });
  } catch {
    return closeStream();
  } finally {
    clearTimeout(timeout);
  }
}
