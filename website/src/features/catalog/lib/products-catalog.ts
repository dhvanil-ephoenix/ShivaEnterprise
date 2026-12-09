import type { CatalogBrand, CatalogSnapshot } from '@/lib/catalog';
import { buildProductsUrl, categoryPath, getCategoryAncestors } from '@/lib/catalog-navigation';
import type { CategoryWithCount, DetailedProduct } from '@/types/machinery';

export const PRODUCTS_PER_PAGE = 12;

export interface ProductCategoryOption {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  count: number;
  totalCount: number;
}

export interface ProductBrandOption {
  id: string;
  slug: string;
  name: string;
  logoUrl: string | null;
  count: number;
}

export interface ProductFilterCriteria {
  categorySlug?: string;
  brandSlug?: string;
  query?: string;
}

export interface PaginatedProductsResult {
  items: DetailedProduct[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
}

export type PaginationToken = number | 'ellipsis';

function compareSortOrder(a: { sortOrder?: number }, b: { sortOrder?: number }) {
  return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER);
}

function getCategorySortPosition(
  categoryMap: ReadonlyMap<string, CategoryWithCount>,
  categoryRank: ReadonlyMap<string, number>,
  categoryId?: string | null,
) {
  if (!categoryId) {
    return {
      rootOrder: Number.MAX_SAFE_INTEGER,
      rootRank: Number.MAX_SAFE_INTEGER,
      directRank: Number.MAX_SAFE_INTEGER,
    };
  }

  const direct = categoryMap.get(categoryId);
  if (!direct) {
    return {
      rootOrder: Number.MAX_SAFE_INTEGER,
      rootRank: Number.MAX_SAFE_INTEGER,
      directRank: Number.MAX_SAFE_INTEGER,
    };
  }

  let root = direct;
  const visited = new Set([direct.id]);
  while (root.parentId && !visited.has(root.parentId)) {
    const parent = categoryMap.get(root.parentId);
    if (!parent) break;
    visited.add(parent.id);
    root = parent;
  }

  return {
    rootOrder: root.sortOrder ?? Number.MAX_SAFE_INTEGER,
    rootRank: categoryRank.get(root.id) ?? Number.MAX_SAFE_INTEGER,
    directRank: categoryRank.get(direct.id) ?? Number.MAX_SAFE_INTEGER,
  };
}

/**
 * Returns published catalog products ordered by category sortOrder first,
 * then each product's sortOrder within its category (falling back to snapshot order).
 */
export function getOrderedCatalogProducts(catalog: CatalogSnapshot): DetailedProduct[] {
  if (!catalog.available || !catalog.products.length) return [];

  const categoryMap = new Map(catalog.categories.map((category) => [category.id, category]));
  const categoryRank = new Map<string, number>();
  catalog.categories
    .map((category, index) => ({ category, index }))
    .sort((a, b) => compareSortOrder(a.category, b.category) || a.index - b.index)
    .forEach((entry, rank) => {
      categoryRank.set(entry.category.id, rank);
    });

  return catalog.products
    .map((product, index) => ({
      product,
      index,
      categoryPos: getCategorySortPosition(categoryMap, categoryRank, product.category?.id),
    }))
    .sort(
      (a, b) =>
        a.categoryPos.rootOrder - b.categoryPos.rootOrder ||
        a.categoryPos.rootRank - b.categoryPos.rootRank ||
        a.categoryPos.directRank - b.categoryPos.directRank ||
        compareSortOrder(a.product, b.product) ||
        a.index - b.index,
    )
    .map((entry) => entry.product);
}

function getCategorySubtreeIds(catalog: CatalogSnapshot, categoryId: string): Set<string> {
  const ids = new Set([categoryId]);
  for (let previousSize = -1; previousSize !== ids.size;) {
    previousSize = ids.size;
    for (const category of catalog.categories) {
      if (category.parentId && ids.has(category.parentId)) {
        ids.add(category.id);
      }
    }
  }
  return ids;
}

export function resolveCategoryByParam(
  catalog: CatalogSnapshot,
  categoryParam?: string,
): CategoryWithCount | null {
  const target = categoryParam?.trim();
  if (!catalog.available || !target) return null;
  return (
    catalog.categories.find((category) => category.slug === target || category.id === target) ?? null
  );
}

export function resolveBrandByParam(
  catalog: CatalogSnapshot,
  orderedProducts: readonly DetailedProduct[],
  brandParam?: string,
): CatalogBrand | null {
  const target = brandParam?.trim();
  if (!catalog.available || !target) return null;

  const catalogBrand = catalog.brands.find(
    (brand) => brand.slug === target || brand.id === target,
  );
  if (catalogBrand) return catalogBrand;

  const productBrand = orderedProducts.find(
    (product) => product.brand && (product.brand.slug === target || product.brand.id === target),
  )?.brand;
  if (!productBrand) return null;

  return {
    id: productBrand.id,
    slug: productBrand.slug || productBrand.id,
    name: productBrand.name,
    logoUrl: null,
  };
}

function productMatchesBrand(product: DetailedProduct, brand: CatalogBrand): boolean {
  if (!product.brand) return false;
  if (product.brand.id === brand.id) return true;
  const productSlug = product.brand.slug?.trim();
  return Boolean(productSlug && productSlug === brand.slug);
}

/**
 * Lists top-level catalog categories in exact Admin order along with product counts
 * (optionally counting matches for an active brand selection).
 */
export function getProductCategoryOptions(
  catalog: CatalogSnapshot,
  orderedProducts: readonly DetailedProduct[],
  activeBrand?: CatalogBrand | null,
): ProductCategoryOption[] {
  if (!catalog.available) return [];

  const roots = catalog.categories
    .filter((category) => !category.parentId)
    .map((category, index) => ({ category, index }))
    .sort((a, b) => compareSortOrder(a.category, b.category) || a.index - b.index)
    .map((entry) => entry.category);

  const pool = roots.length ? roots : catalog.categories.slice().sort(compareSortOrder);

  return pool
    .map((category) => {
      const subtreeIds = getCategorySubtreeIds(catalog, category.id);
      const categoryProducts = orderedProducts.filter(
        (product) => product.category && subtreeIds.has(product.category.id),
      );
      const count = activeBrand
        ? categoryProducts.filter((product) => productMatchesBrand(product, activeBrand)).length
        : categoryProducts.length;

      return {
        id: category.id,
        slug: category.slug,
        name: category.name.trim(),
        sortOrder: category.sortOrder ?? Number.MAX_SAFE_INTEGER,
        count,
        totalCount: categoryProducts.length,
      };
    })
    .filter((option) => option.totalCount > 0);
}

/**
 * Builds active brand options scoped to the selected category (or all products when All),
 * excluding brands without any published machinery models.
 */
export function getProductBrandOptions(
  catalog: CatalogSnapshot,
  orderedProducts: readonly DetailedProduct[],
  activeCategory?: CategoryWithCount | null,
): ProductBrandOption[] {
  if (!catalog.available) return [];

  const categoryIds = activeCategory ? getCategorySubtreeIds(catalog, activeCategory.id) : null;
  const scopedProducts = categoryIds
    ? orderedProducts.filter((product) => product.category && categoryIds.has(product.category.id))
    : orderedProducts;

  const brandMapById = new Map(catalog.brands.map((brand) => [brand.id, brand]));
  const aggregated = new Map<string, ProductBrandOption>();

  for (const product of scopedProducts) {
    if (!product.brand) continue;
    const canonical = brandMapById.get(product.brand.id);
    const slug = (canonical?.slug || product.brand.slug || product.brand.id).trim();
    const key = slug || product.brand.id;
    const existing = aggregated.get(key);

    if (existing) {
      existing.count += 1;
    } else {
      aggregated.set(key, {
        id: canonical?.id || product.brand.id,
        slug: key,
        name: (canonical?.name || product.brand.name).trim(),
        logoUrl: canonical?.logoUrl ?? null,
        count: 1,
      });
    }
  }

  return [...aggregated.values()].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
  );
}

export function filterProductsCatalog(
  orderedProducts: readonly DetailedProduct[],
  catalog: CatalogSnapshot,
  criteria: ProductFilterCriteria,
): DetailedProduct[] {
  if (!catalog.available || !orderedProducts.length) return [];

  const activeCategory = resolveCategoryByParam(catalog, criteria.categorySlug);
  const categoryIds = activeCategory ? getCategorySubtreeIds(catalog, activeCategory.id) : null;
  const activeBrand = resolveBrandByParam(catalog, orderedProducts, criteria.brandSlug);
  const normalizedQuery = criteria.query?.trim().toLocaleLowerCase() ?? '';

  return orderedProducts.filter((product) => {
    if (categoryIds && (!product.category || !categoryIds.has(product.category.id))) {
      return false;
    }
    if (activeBrand && !productMatchesBrand(product, activeBrand)) {
      return false;
    }
    if (!normalizedQuery) return true;

    return [
      product.title,
      product.brand?.name,
      product.category?.name,
      product.series?.name,
      product.variant,
      product.horsepower,
      product.descriptionIntro,
    ].some((field) => field?.toLocaleLowerCase().includes(normalizedQuery));
  });
}

export function paginateProducts(
  products: readonly DetailedProduct[],
  requestedPage = 1,
  pageSize = PRODUCTS_PER_PAGE,
): PaginatedProductsResult {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = products.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const rawPage = Number.isFinite(requestedPage) ? Math.floor(requestedPage) : 1;
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * safePageSize;
  const items = products.slice(startIndex, startIndex + safePageSize);
  const endIndex = startIndex + items.length;

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
  };
}

export function buildPaginationRange(
  currentPage: number,
  totalPages: number,
): PaginationToken[] {
  if (totalPages <= 1) return [1];
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PaginationToken[] = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) tokens.push('ellipsis');
  for (let page = left; page <= right; page += 1) {
    tokens.push(page);
  }
  if (right < totalPages - 1) tokens.push('ellipsis');
  tokens.push(totalPages);

  return tokens;
}

export function parsePageNumber(value?: string | string[] | null): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return 1;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function getProductsFilterTrail(
  catalog: CatalogSnapshot,
  category: CategoryWithCount | null,
  brand: CatalogBrand | null,
) {
  const trail = (category ? [...getCategoryAncestors(catalog, category), category] : [])
    .map((item) => ({ name: item.name, href: categoryPath(item.slug) }));
  if (brand) {
    trail.push({ name: brand.name, href: buildProductsUrl({ categorySlug: category?.slug, brandSlug: brand.slug }) });
  }
  return trail;
}
