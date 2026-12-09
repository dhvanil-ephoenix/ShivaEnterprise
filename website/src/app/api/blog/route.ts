import { getBlogIndexContent, getBlogRevision } from '@/features/blog/public-content';

const headers = { 'Cache-Control': 'no-store' };

export async function GET(request: Request) {
  try {
    const revisionOnly = new URL(request.url).searchParams.get('view') === 'revision';
    const content = revisionOnly ? await getBlogRevision() : await getBlogIndexContent();
    return Response.json(content, { headers });
  } catch {
    return Response.json({ error: 'Blog unavailable' }, { status: 503, headers });
  }
}
