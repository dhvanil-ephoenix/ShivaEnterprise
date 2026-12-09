import { unstable_cache } from 'next/cache';
import { CLOUDINARY_HOST } from '@/config/media';
import type { CatalogSnapshot } from '@/lib/catalog';

const checkBrochure = unstable_cache(async (address: string) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(address, {
      method: 'HEAD', cache: 'no-store', redirect: 'manual', signal: controller.signal,
    });
    const type = response.headers.get('content-type')?.split(';')[0];
    return response.ok && (type === 'application/pdf' || type === 'application/octet-stream');
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}, ['public-brochure-status'], { revalidate: 3600 });

export async function verifiedBrochure(value?: string | null) {
  if (!value) return null;
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.origin !== 'https://' + CLOUDINARY_HOST || url.username || url.password) return null;
  return await checkBrochure(url.href) ? url.href : null;
}

export async function catalogWithVerifiedBrochures(catalog: CatalogSnapshot) {
  const products = [...catalog.products];
  const indices = products.flatMap((product, index) => product.specPdfUrl ? [index] : []);
  async function worker() {
    for (let index = indices.pop(); index !== undefined; index = indices.pop()) {
      const product = products[index];
      products[index] = { ...product, specPdfUrl: await verifiedBrochure(product.specPdfUrl) };
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, indices.length) }, worker));
  return { ...catalog, products };
}
