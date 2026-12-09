import { ImageResponse } from 'next/og';
import { getCatalogSnapshot } from '@/lib/data';
import {
  filterProductsCatalog,
  getOrderedCatalogProducts,
  resolveBrandByParam,
  resolveCategoryByParam,
} from '@/features/catalog/lib/products-catalog';
import {
  loadOgFonts,
  loadOgLogoDataUri,
  resolveOgPhoto,
} from '@/lib/og/og-assets';
import { getOrRenderCachedOgPng } from '@/lib/og/og-cache';
import {
  ogNotFoundResponse,
  ogUnavailableResponse,
} from '@/lib/og/og-response';
import {
  OG_IMAGE_SIZE,
  renderCatalogOgTemplate,
} from '@/lib/og/og-templates';

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCategory = searchParams.get('category')?.trim() ?? '';
  const rawBrand = searchParams.get('brand')?.trim() ?? '';

  const catalog = await getCatalogSnapshot().catch(() => null);
  if (!catalog || !catalog.available) return ogUnavailableResponse();

  const ordered = getOrderedCatalogProducts(catalog);
  const category = rawCategory ? resolveCategoryByParam(catalog, rawCategory) : null;
  const brand = rawBrand ? resolveBrandByParam(catalog, ordered, rawBrand) : null;

  if ((rawCategory && !category) || (rawBrand && !brand)) {
    return ogNotFoundResponse();
  }

  return getOrRenderCachedOgPng(
    `catalog:${category?.slug ?? ''}:${brand?.slug ?? ''}`,
    async () => {
      const [fonts, logoDataUri] = await Promise.all([
        loadOgFonts(),
        loadOgLogoDataUri(),
      ]);

      const filtered = filterProductsCatalog(ordered, catalog, {
        categorySlug: category?.slug ?? '',
        brandSlug: brand?.slug ?? '',
      });

      const title = brand?.name || category?.name || 'Complete Machinery';
      const accent = brand && category ? category.name : category ? 'Collection & Specs' : brand ? 'Machinery Models' : 'Catalog';
      const eyebrow = [
        'Shiva Enterprise Catalog',
        brand?.name && category?.name ? `${brand.name} · ${category.name}` : null,
      ].filter(Boolean).join(' · ');

      const candidateImage =
        category?.imageUrl ||
        filtered.find((item) => item.images.length)?.images[0]?.url ||
        ordered.find((item) => item.images.length)?.images[0]?.url;

      const fallbackHint = [category?.slug, category?.name, brand?.name].filter(Boolean).join(' ');
      const photo = await resolveOgPhoto(candidateImage, fallbackHint);

      const count = filtered.length || ordered.length;
      const modelCountLabel = count > 0 ? `${count} ${count === 1 ? 'Model' : 'Models'}` : 'All Models';
      const description =
        brand && category
          ? `Compare ${brand.name} ${category.name.toLowerCase()} models, specifications & request official export pricing.`
          : category
            ? `Browse verified ${category.name.toLowerCase()} models, technical specifications & direct quotation support.`
            : brand
              ? `Explore authorized ${brand.name} agricultural and construction machinery backed by genuine OEM spares.`
              : 'Compare tractors, excavators, wheel loaders & harvesters with verified specifications.';

      return new ImageResponse(
        renderCatalogOgTemplate({
          title,
          accent,
          eyebrow,
          description,
          modelCountLabel,
          photo,
          logoDataUri,
        }),
        { ...OG_IMAGE_SIZE, fonts },
      );
    },
    CACHE_HEADERS,
  );
}
