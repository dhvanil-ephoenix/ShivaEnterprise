import type { CategoryWithCount, DetailedProduct } from '@/types/machinery';

export interface CatalogBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
}
export interface CatalogSnapshot {
  available: boolean;
  categories: CategoryWithCount[];
  products: DetailedProduct[];
  brands: CatalogBrand[];
}

export const unavailableCatalog: CatalogSnapshot = {
  available: false, categories: [], products: [], brands: [],
};

export const CATALOG_RETRY_HEADER = 'X-Catalog-Retry-After';

export function isAvailableCatalog(data: unknown): data is CatalogSnapshot {
  if (typeof data !== 'object' || data === null) return false;
  const snapshot = data as Partial<CatalogSnapshot>;
  return snapshot.available === true && Array.isArray(snapshot.categories)
    && Array.isArray(snapshot.products) && Array.isArray(snapshot.brands);
}
