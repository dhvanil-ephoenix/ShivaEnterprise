import { getCatalogSnapshot } from '@/lib/data';
import { buildLlmsTxt, createLlmsResponse } from '@/lib/server/llms-txt';

export async function GET(request: Request) {
  const baseUrl = new URL(request.url).origin;
  const catalog = await getCatalogSnapshot();
  const body = buildLlmsTxt(catalog, { baseUrl });
  return createLlmsResponse(body, catalog.available, '/llms.txt', baseUrl);
}
