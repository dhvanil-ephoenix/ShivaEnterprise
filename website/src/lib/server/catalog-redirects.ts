import type { CatalogSnapshot } from '@/lib/catalog';
import { brandPath, buildProductsUrl, categoryPath } from '@/lib/catalog-navigation';
import {
  getOrderedCatalogProducts,
  resolveBrandByParam,
  resolveCategoryByParam,
} from '@/features/catalog/lib/products-catalog';

export type RedirectSearchParams = Record<string, string | string[] | undefined>;

function appendSearchParams(
  destination: string,
  searchParams: RedirectSearchParams | URLSearchParams,
  excludeKeys: readonly string[],
): string {
  const [pathname, existingQuery = ''] = destination.split('?');
  const params = new URLSearchParams(existingQuery);
  const excluded = new Set(excludeKeys);

  if (searchParams instanceof URLSearchParams) {
    for (const [key, value] of searchParams) {
      if (!excluded.has(key)) params.append(key, value);
    }
  } else {
    for (const [key, rawValue] of Object.entries(searchParams)) {
      if (excluded.has(key) || rawValue === undefined) continue;
      if (Array.isArray(rawValue)) {
        for (const item of rawValue) params.append(key, item);
      } else {
        params.append(key, rawValue);
      }
    }
  }

  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function findProductByAlias(catalog: CatalogSnapshot, slug: string) {
  return (
    catalog.products.find((item) => item.slug === slug) ||
    catalog.products.find((item) => item.id === slug) ||
    catalog.products.find((item) => item.previousSlugs?.includes(slug)) ||
    null
  );
}

/** Resolves `/categories/[slug]` to a valid category or product URL, or null when missing. */
export function resolveCategoryOrProductRedirect(
  catalog: CatalogSnapshot,
  slug: string,
  searchParams: RedirectSearchParams | URLSearchParams = {},
): string | null {
  const category = resolveCategoryByParam(catalog, slug);
  if (category) {
    return appendSearchParams(categoryPath(category.slug), searchParams, ['category']);
  }
  const product = findProductByAlias(catalog, slug);
  if (product) {
    return appendSearchParams(`/products/${encodeURIComponent(product.slug)}`, searchParams, []);
  }
  return null;
}

/** Resolves `/categories/[slug]/models` only when the category exists in the live catalog. */
export function resolveCategoryModelsRedirect(
  catalog: CatalogSnapshot,
  slug: string,
  searchParams: RedirectSearchParams | URLSearchParams = {},
): string | null {
  const category = resolveCategoryByParam(catalog, slug);
  if (!category) return null;
  return appendSearchParams(categoryPath(category.slug), searchParams, ['category']);
}

/** Resolves `/categories/[slug]/brands/[brand]` only when both category and brand exist. */
export function resolveCategoryBrandRedirect(
  catalog: CatalogSnapshot,
  categoryParam: string,
  brandParam: string,
  searchParams: RedirectSearchParams | URLSearchParams = {},
): string | null {
  const category = resolveCategoryByParam(catalog, categoryParam);
  if (!category) return null;
  const brand = resolveBrandByParam(catalog, getOrderedCatalogProducts(catalog), brandParam);
  if (!brand) return null;
  return appendSearchParams(
    buildProductsUrl({ categorySlug: category.slug, brandSlug: brand.slug }),
    searchParams,
    ['category', 'brand'],
  );
}

/** Resolves `/brands/[slug]` only when the brand exists in the live catalog. */
export function resolveBrandRedirect(
  catalog: CatalogSnapshot,
  slug: string,
  searchParams: RedirectSearchParams | URLSearchParams = {},
): string | null {
  const brand = resolveBrandByParam(catalog, getOrderedCatalogProducts(catalog), slug);
  if (!brand) return null;
  return appendSearchParams(brandPath(brand.slug), searchParams, ['brand']);
}

/** Resolves `/tractors` dynamically to the active tractor category slug. */
export function resolveTractorsRedirect(
  catalog: CatalogSnapshot,
  searchParams: RedirectSearchParams | URLSearchParams = {},
): string | null {
  const category =
    resolveCategoryByParam(catalog, 'tractor') ??
    resolveCategoryByParam(catalog, 'tractors') ??
    catalog.categories.find((item) => /\btractors?\b/i.test(item.name)) ??
    null;
  if (!category) return null;
  return appendSearchParams(categoryPath(category.slug), searchParams, ['category']);
}
