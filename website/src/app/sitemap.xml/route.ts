import { getCatalogSnapshot } from '@/lib/data';
import { buildSitemap } from '@/lib/server/sitemap';
import { originFromHeaders } from '@/lib/server/request-origin';
import { getBlogPublicContent } from '@/features/blog/public-content';

function xmlText(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export async function GET(request: Request) {
  const catalog = await getCatalogSnapshot();
  const blogContent = catalog.available ? await getBlogPublicContent().catch(() => null) : null;
  if (!blogContent) {
    return new Response('Catalog temporarily unavailable', {
      status: 503,
      headers: { 'Retry-After': '60', 'Cache-Control': 'no-store' },
    });
  }
  const origin = originFromHeaders(request.headers, new URL(request.url).origin);
  const entries = buildSitemap(catalog, origin, blogContent.articles).map(({ url }) =>
    `<url><loc>${xmlText(url)}</loc></url>`);
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
  ].join('\n');
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}
