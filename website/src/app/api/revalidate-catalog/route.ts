import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { CATALOG_CACHE_TAG, refreshCatalogSnapshot } from '@/lib/data';
import { BLOG_PUBLIC_CONTENT_CACHE_TAG, getBlogPublicContent } from '@/features/blog/public-content';
import { getTestimonials, TESTIMONIALS_CACHE_TAG } from '@/features/home/lib/testimonials';
import { clearOgImageCache } from '@/lib/og/og-cache';

export async function POST(request: Request) {
  const secret = process.env.CATALOG_REVALIDATE_SECRET;
  const authorization = request.headers.get('authorization') ?? '';
  const supplied = authorization.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';

  if (!secret || !supplied) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const expectedBytes = Buffer.from(secret);
  const suppliedBytes = Buffer.from(supplied);
  if (expectedBytes.length !== suppliedBytes.length
    || !timingSafeEqual(expectedBytes, suppliedBytes)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Preserve the last good snapshots while the fresh backend data is loaded.
  revalidateTag(CATALOG_CACHE_TAG, 'max');
  revalidateTag(BLOG_PUBLIC_CONTENT_CACHE_TAG, 'max');
  revalidateTag(TESTIMONIALS_CACHE_TAG, 'max');
  revalidatePath('/', 'layout');
  clearOgImageCache();
  try {
    const [catalog] = await Promise.all([
      refreshCatalogSnapshot({ retryNow: true }),
      getBlogPublicContent().catch(() => null),
      getTestimonials().catch(() => null),
    ]);
    if (!catalog.available) {
      return NextResponse.json({ error: 'Catalog refresh failed' }, { status: 502 });
    }
    return NextResponse.json({ revalidated: true, available: true });
  } catch {
    return NextResponse.json({ error: 'Catalog refresh failed' }, { status: 502 });
  }
}
