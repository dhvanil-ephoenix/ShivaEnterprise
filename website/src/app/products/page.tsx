import type { Metadata } from 'next';
import { getRequestOrigin } from '@/lib/server/request-origin';
import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata } from '@/config/seo';
import { getCatalogSnapshot } from '@/lib/data';
import { CatalogPageSchema } from '@/features/catalog/components/catalog-page-schema';
import { ProductsCatalogView } from '@/features/catalog/components/products-catalog-view';
import {
  filterProductsCatalog,
  getOrderedCatalogProducts,
  getProductsFilterTrail,
  paginateProducts,
  parsePageNumber,
  PRODUCTS_PER_PAGE,
  resolveBrandByParam,
  resolveCategoryByParam,
} from '@/features/catalog/lib/products-catalog';

type ProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function firstParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? '';
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const [origin, params, catalog] = await Promise.all([
    getRequestOrigin(),
    searchParams,
    getCatalogSnapshot(),
  ]);
  const orderedProducts = getOrderedCatalogProducts(catalog);
  const rawCategory = firstParam(params.category);
  const rawBrand = firstParam(params.brand);
  const resolvedCategory = resolveCategoryByParam(catalog, rawCategory);
  const resolvedBrand = resolveBrandByParam(catalog, orderedProducts, rawBrand);

  const ogQuery = new URLSearchParams();
  if (resolvedCategory?.slug) ogQuery.set('category', resolvedCategory.slug);
  if (resolvedBrand?.slug) ogQuery.set('brand', resolvedBrand.slug);

  const hasFilter = ogQuery.size > 0;
  const filterLabel = [resolvedBrand?.name, resolvedCategory?.name].filter(Boolean).join(' ');

  return buildPageMetadata(
    {
      ...pageMetadata['/products'],
      imageUrl: hasFilter ? `/og/catalog?${ogQuery.toString()}` : pageMetadata['/products'].imageUrl,
      imageAlt: filterLabel ? `${filterLabel} | Shiva Enterprise` : pageMetadata['/products'].imageAlt,
    },
    origin,
  );
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const [params, catalog] = await Promise.all([searchParams, getCatalogSnapshot()]);
  const orderedProducts = getOrderedCatalogProducts(catalog);

  const rawCategory = firstParam(params.category);
  const rawBrand = firstParam(params.brand);
  const rawQuery = firstParam(params.q || params.search);
  const requestedPage = parsePageNumber(params.page);

  const resolvedCategory = resolveCategoryByParam(catalog, rawCategory);
  const resolvedBrand = resolveBrandByParam(catalog, orderedProducts, rawBrand);

  const filteredProducts = filterProductsCatalog(orderedProducts, catalog, {
    categorySlug: resolvedCategory?.slug ?? '',
    brandSlug: resolvedBrand?.slug ?? '',
    query: rawQuery,
  });
  const paged = paginateProducts(filteredProducts, requestedPage, PRODUCTS_PER_PAGE);

  const trail = [
    { name: 'Products', href: '/products' },
    ...getProductsFilterTrail(catalog, resolvedCategory, resolvedBrand),
  ];
  const current = trail[trail.length - 1];

  return (
    <>
      <CatalogPageSchema
        name={current.name}
        path={current.href}
        breadcrumbs={trail.slice(0, -1)}
        items={paged.items.map((product) => ({
          name: product.title,
          href: `/products/${encodeURIComponent(product.slug)}`,
        }))}
      />
      <ProductsCatalogView />
    </>
  );
}
