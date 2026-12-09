'use client';

import { useEffect, useRef, useState } from 'react';

export function useLiveContent<T>(url: string, initial: T) {
  const [content, setContent] = useState(initial);
  const last = useRef(JSON.stringify(initial));

  useEffect(() => {
    const serialized = JSON.stringify(initial);
    if (last.current !== serialized) {
      last.current = serialized;
      setContent(initial);
    }
  }, [initial]);

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    async function refresh() {
      if (inFlight || controller.signal.aborted || document.visibilityState !== 'visible') return;
      inFlight = true;
      try {
        const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
        if (!response.ok) return;
        const data: T = await response.json();
        const serialized = JSON.stringify(data);
        if (!controller.signal.aborted && serialized !== last.current) {
          last.current = serialized;
          setContent(data);
        }
      } catch {
        // Keep the last successful response through a temporary outage.
      } finally {
        inFlight = false;
      }
    }

    void refresh();
    // Keep open tabs fresh without sending a full content request every few seconds.
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [url]);

  return content;
}
