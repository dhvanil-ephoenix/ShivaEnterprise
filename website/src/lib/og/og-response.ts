import 'server-only';

/** Decodes a route slug segment safely, rejecting empty or malformed encodings. */
export function decodeOgSlug(slug: string): string | null {
  try {
    const decoded = decodeURIComponent(slug);
    return decoded.trim() ? decoded : null;
  } catch {
    return null;
  }
}

/** Returns an uncached 404 response for unknown or missing OG image targets. */
export function ogNotFoundResponse(): Response {
  return new Response('Not found', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/** Returns an uncached 503 response when upstream catalog or blog data is unavailable. */
export function ogUnavailableResponse(): Response {
  return new Response('Catalog temporarily unavailable', {
    status: 503,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Retry-After': '60',
      'Cache-Control': 'no-store',
    },
  });
}
