import { getCatalogSnapshot } from '@/lib/data';
import { resolveTractorsRedirect } from '@/lib/server/catalog-redirects';

export async function GET(request: Request) {
  const catalog = await getCatalogSnapshot();
  if (!catalog.available) {
    return new Response('Catalog temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' },
    });
  }
  const destination = resolveTractorsRedirect(catalog, new URL(request.url).searchParams);
  if (!destination) {
    return new Response('Not found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  return new Response(null, { status: 308, headers: { Location: destination } });
}
