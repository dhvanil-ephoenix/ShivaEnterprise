import { QueryClient, defaultShouldDehydrateQuery, isServer } from '@tanstack/react-query';

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        retry: 1,
        retryDelay: attempt => Math.min(250 * 2 ** attempt, 1000)
      },
      dehydrate: {
        // Never serialize in-flight requests into the RSC payload. If an
        // upstream fetch fails after the server rendered, Next.js cannot
        // serialize that rejected promise and logs a redacted hydration error.
        shouldDehydrateQuery: defaultShouldDehydrateQuery
      }
    }
  });
}

/** Let fast server prefetches hydrate, but don't hold a route open on an unavailable API. */
export async function prefetchForHydration(promise: Promise<unknown>, timeoutMs = 1000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const settled = promise.then(() => undefined, () => undefined);
  await Promise.race([
    settled,
    new Promise<void>(resolve => {
      timer = setTimeout(resolve, timeoutMs);
    })
  ]);
  if (timer) clearTimeout(timer);
}

let browserQueryClient: QueryClient | undefined = undefined;

export function getQueryClient() {
  if (isServer) {
    return makeQueryClient();
  } else {
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}
