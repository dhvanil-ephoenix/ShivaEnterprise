import 'server-only';

interface CachedOgEntry {
  bytes: Uint8Array;
  expiresAt: number;
}

const MAX_ENTRIES = 80;
const TTL_MS = 60 * 60 * 1000;

const globalForOgCache = globalThis as typeof globalThis & {
  shivaOgImageCache?: Map<string, CachedOgEntry>;
};

const cache = (globalForOgCache.shivaOgImageCache ??= new Map<string, CachedOgEntry>());

/** Clears all cached OG PNG entries when catalog or blog content is revalidated. */
export function clearOgImageCache(): void {
  cache.clear();
}

/**
 * Serves a bounded in-memory LRU PNG buffer for dynamic OG routes
 * so repeated social/bot requests avoid re-running Satori encoding.
 */
export async function getOrRenderCachedOgPng(
  key: string,
  render: () => Promise<Response>,
  headers: Record<string, string>,
): Promise<Response> {
  const now = Date.now();
  const existing = cache.get(key);
  if (existing && existing.expiresAt > now) {
    // Refresh LRU order on hit
    cache.delete(key);
    cache.set(key, existing);
    return new Response(new Uint8Array(existing.bytes), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        ...headers,
      },
    });
  }

  const response = await render();
  if (!response.ok) return response;

  const bytes = new Uint8Array(await response.arrayBuffer());
  if (cache.size >= MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(key, { bytes, expiresAt: now + TTL_MS });

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      ...headers,
    },
  });
}
