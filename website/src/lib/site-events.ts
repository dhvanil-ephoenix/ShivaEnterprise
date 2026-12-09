export function recordSiteEvent(event: string, fields: Record<string, string | number> = {}) {
  const browser = window as Window & { dataLayer?: Record<string, unknown>[] };
  (browser.dataLayer ??= []).push({ event, page_path: window.location.pathname, ...fields });
}
