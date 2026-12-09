'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CATALOG_RETRY_HEADER, isAvailableCatalog, unavailableCatalog, type CatalogSnapshot } from '@/lib/catalog';

const CatalogContext = createContext<CatalogSnapshot>(unavailableCatalog);
const REFRESH_INTERVAL_MS = 30_000;
const MAX_RETRY_DELAY_MS = 60_000;

export function CatalogProvider({ initialCatalog, children }: {
  initialCatalog: CatalogSnapshot; children: React.ReactNode;
}) {
  const [catalog, setCatalog] = useState(initialCatalog);
  const snapshot = useRef(JSON.stringify(initialCatalog));
  const hasLiveSnapshot = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (initialCatalog.available && !hasLiveSnapshot.current) {
      snapshot.current = JSON.stringify(initialCatalog);
      setCatalog(initialCatalog);
    }
  }, [initialCatalog]);

  useEffect(() => {
    const controller = new AbortController();
    let events: EventSource | undefined;
    let timer: number | undefined;
    let inFlight = false;
    let retryAt = 0;
    let retryDelay = 15_000;
    let streamRetryAt = 0;

    function isVisible() {
      return !controller.signal.aborted && document.visibilityState === 'visible';
    }

    function closeEvents() {
      events?.close();
      events = undefined;
    }

    function schedule(delay: number) {
      window.clearTimeout(timer);
      if (isVisible()) timer = window.setTimeout(() => void refresh(), delay);
    }

    function backOff(retryHintMs = 0) {
      closeEvents();
      const delay = Math.max(retryDelay, Math.min(retryHintMs, MAX_RETRY_DELAY_MS));
      retryAt = Date.now() + delay;
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_DELAY_MS);
      schedule(delay);
    }

    function connectEvents() {
      if (events || !isVisible() || Date.now() < streamRetryAt || typeof EventSource === 'undefined') return;

      const stream = new EventSource('/api/catalog/events');
      events = stream;
      stream.addEventListener('catalog-change', () => void refresh());
      stream.addEventListener('error', () => {
        if (events !== stream) return;
        closeEvents();
        streamRetryAt = Date.now() + REFRESH_INTERVAL_MS;
      });
    }

    async function refresh() {
      if (!isVisible() || inFlight) return;
      const remaining = retryAt - Date.now();
      if (remaining > 0) {
        schedule(remaining);
        return;
      }
      inFlight = true;

      try {
        // The response is already marked no-store. Sending a no-cache request
        // header would also bypass the server's Next Data Cache in development.
        const response = await fetch('/api/catalog', { signal: controller.signal });
        const retrySeconds = Number(response.headers.get(CATALOG_RETRY_HEADER) || 0);
        const retryHintMs = Number.isFinite(retrySeconds) ? retrySeconds * 1_000 : 0;

        if (!response.ok) {
          backOff(retryHintMs);
          return;
        }
        const next: unknown = await response.json();
        if (controller.signal.aborted) return;
        if (!isAvailableCatalog(next)) {
          backOff(retryHintMs);
          return;
        }

        hasLiveSnapshot.current = true;
        const serialized = JSON.stringify(next);
        if (serialized !== snapshot.current) {
          snapshot.current = serialized;
          setCatalog(next);
          router.refresh();
        }

        if (retryHintMs > 0) {
          backOff(retryHintMs);
          return;
        }
        retryAt = 0;
        retryDelay = 15_000;
        connectEvents();
        schedule(REFRESH_INTERVAL_MS);
      } catch {
        // Leave the last successful catalog on the page while offline.
        if (!controller.signal.aborted) backOff();
      } finally {
        inFlight = false;
      }
    }

    function updateVisibility() {
      if (isVisible()) {
        void refresh();
      } else {
        closeEvents();
        window.clearTimeout(timer);
      }
    }

    window.addEventListener('focus', updateVisibility);
    document.addEventListener('visibilitychange', updateVisibility);
    updateVisibility();
    return () => {
      controller.abort();
      closeEvents();
      window.clearTimeout(timer);
      window.removeEventListener('focus', updateVisibility);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, [router]);

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() { return useContext(CatalogContext); }
