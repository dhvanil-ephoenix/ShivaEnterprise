import { NextResponse } from 'next/server';
import { CATALOG_RETRY_HEADER } from '@/lib/catalog';
import { getCatalogRetryAfterSeconds, refreshCatalogSnapshot } from '@/lib/data';

export async function GET() {
  const catalog = await refreshCatalogSnapshot();
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  const retryAfter = getCatalogRetryAfterSeconds();
  if (retryAfter) {
    headers.set(CATALOG_RETRY_HEADER, String(retryAfter));
    if (!catalog.available) headers.set('Retry-After', String(retryAfter));
  }
  return NextResponse.json(catalog, { status: catalog.available ? 200 : 503, headers });
}
