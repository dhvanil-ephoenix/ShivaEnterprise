export function isSameOriginAdminRequest(headers: Headers, requestUrl: Pick<URL, 'origin' | 'protocol'>): boolean {
  const fetchSite = headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site' || fetchSite === 'same-site') return false;

  const origin = headers.get('origin');
  if (origin === null) return true;

  // Next can build its request URL with the bind hostname instead of the browser's Host.
  const host = headers.get('host');
  if (!host) return origin === requestUrl.origin;
  if (/[\s,/@?#\\]/.test(host)) return false;
  return URL.canParse(`${requestUrl.protocol}//${host}`)
    && origin === new URL(`${requestUrl.protocol}//${host}`).origin;
}
