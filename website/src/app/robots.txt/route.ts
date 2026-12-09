import { originFromHeaders } from '@/lib/server/request-origin';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const origin = originFromHeaders(request.headers, new URL(request.url).origin);
  const rules = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ];
  return new Response(rules.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}
