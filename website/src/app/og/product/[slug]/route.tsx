import { ImageResponse } from 'next/og';
import { getCatalogSnapshot } from '@/lib/data';
import {
  loadOgFonts,
  loadOgLogoDataUri,
  resolveOgPhoto,
} from '@/lib/og/og-assets';
import { getOrRenderCachedOgPng } from '@/lib/og/og-cache';
import {
  decodeOgSlug,
  ogNotFoundResponse,
  ogUnavailableResponse,
} from '@/lib/og/og-response';
import {
  OG_IMAGE_SIZE,
  renderProductOgTemplate,
} from '@/lib/og/og-templates';

type RouteContext = { params: Promise<{ slug: string }> };

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const decodedSlug = decodeOgSlug(slug);
  if (!decodedSlug) return ogNotFoundResponse();

  const catalog = await getCatalogSnapshot().catch(() => null);
  if (!catalog || !catalog.available) return ogUnavailableResponse();

  const product =
    catalog.products.find((item) => item.slug === decodedSlug) ||
    catalog.products.find((item) => item.id === decodedSlug) ||
    catalog.products.find((item) => item.previousSlugs?.includes(decodedSlug)) ||
    null;
  if (!product) return ogNotFoundResponse();

  return getOrRenderCachedOgPng(
    `product:${product.slug || product.id}`,
    async () => {
      const [fonts, logoDataUri] = await Promise.all([
        loadOgFonts(),
        loadOgLogoDataUri(),
      ]);

      const title = product.title;
      const fallbackHint = [
        product.category?.slug,
        product.category?.name,
        product.title,
      ].filter(Boolean).join(' ');

      const photo = await resolveOgPhoto(product.images[0]?.url, fallbackHint);
      const summary =
        product.descriptionIntro?.trim() ||
        `Explore ${title} technical specifications, images, and export quotation support from Shiva Enterprise, Gujarat.`;

      return new ImageResponse(
        renderProductOgTemplate({
          title,
          brandName: product.brand?.name,
          categoryName: product.category?.name,
          horsepower: product.horsepower,
          variant: product.variant,
          seriesName: product.series?.name,
          summary,
          photo,
          logoDataUri,
        }),
        { ...OG_IMAGE_SIZE, fonts },
      );
    },
    CACHE_HEADERS,
  );
}
