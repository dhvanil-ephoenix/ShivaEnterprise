import { catalogWithVerifiedBrochures } from '@/lib/server/verified-brochure';
import { getCatalogSnapshot } from '@/lib/data';
import { buildLlmsFullTxt, createLlmsResponse } from '@/lib/server/llms-txt';
import { getBlogPublicContent } from '@/features/blog/public-content';

export async function GET(request: Request) {
  const baseUrl = new URL(request.url).origin;
  const catalog = await getCatalogSnapshot();
  const blogContent = catalog.available ? await getBlogPublicContent().catch(() => null) : null;
  const body = buildLlmsFullTxt(await catalogWithVerifiedBrochures(catalog), { baseUrl, blogArticles: blogContent?.articles ?? [] });
  return createLlmsResponse(body, catalog.available && blogContent !== null, '/llms-full.txt', baseUrl);
}
