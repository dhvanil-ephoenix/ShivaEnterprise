import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { connection } from 'next/server';
import { catalogApiUrl, organizationSlug } from '@/config/server';
import { isAvailableCatalog, unavailableCatalog, type CatalogSnapshot } from './catalog';
export { buildMediaUrl } from './server/catalog-media';

export type { CategoryWithCount, DetailedProduct, SpecField, SpecSection } from '@/types/machinery';

export const CATALOG_CACHE_TAG = 'public-catalog';
const CATALOG_CACHE_SECONDS = 30;

type CachedCatalog = { snapshot: CatalogSnapshot; loadedAt: number };
type CatalogRefreshState = {
  latest?: CachedCatalog;
  pending?: Promise<CachedCatalog | undefined>;
  retryAt: number;
};

// Route handlers and page renders may load this module in different bundles.
// Share the latest successful read and retry window within the server process.
const refreshStates = (globalThis as typeof globalThis & {
  shivaCatalogRefreshStates?: Map<string, CatalogRefreshState>;
}).shivaCatalogRefreshStates ??= new Map();
const stateKey = JSON.stringify([catalogApiUrl, organizationSlug]);
const refreshState = refreshStates.get(stateKey) ?? { retryAt: 0 };
refreshStates.set(stateKey, refreshState);

async function loadCatalogSnapshot(): Promise<CatalogSnapshot> {
  const res = await fetch(`${catalogApiUrl}/api/catalog?${new URLSearchParams({ org: organizationSlug })}`, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`Catalog API returned HTTP ${res.status}`);

  const data: unknown = await res.json();
  if (isAvailableCatalog(data)) return data;
  throw new Error('Catalog API response is incomplete');
}

function loadCatalogIfReady(): Promise<CachedCatalog | undefined> {
  if (refreshState.pending) return refreshState.pending;
  if (Date.now() < refreshState.retryAt) return Promise.resolve(undefined);
  refreshState.pending = loadCatalogSnapshot().then((snapshot) => {
    const latest = { snapshot, loadedAt: Date.now() };
    refreshState.latest = latest;
    refreshState.retryAt = 0;
    return latest;
  }).catch(() => {
    refreshState.retryAt = Date.now() + CATALOG_CACHE_SECONDS * 1_000;
    return undefined;
  }).finally(() => {
    refreshState.pending = undefined;
  });
  return refreshState.pending;
}

// The persistent cache only contains successful snapshots. If an expected
// backend failure occurs during revalidation, keep serving the last one.
const getCachedCatalogSnapshot = unstable_cache(
  async () => {
    const entry = await loadCatalogIfReady() ?? refreshState.latest;
    if (entry) return entry;
    throw new Error('Catalog backend unavailable');
  },
  [CATALOG_CACHE_TAG, catalogApiUrl, organizationSlug],
  { tags: [CATALOG_CACHE_TAG], revalidate: CATALOG_CACHE_SECONDS },
);

export function getCatalogRetryAfterSeconds(): number {
  return Math.max(0, Math.ceil((refreshState.retryAt - Date.now()) / 1_000));
}

export async function refreshCatalogSnapshot({ retryNow = false } = {}): Promise<CatalogSnapshot> {
  if (retryNow) {
    // Finish reads that may have started before the admin write committed.
    await refreshState.pending;
    refreshState.retryAt = 0;
  }
  const live = retryNow ? loadCatalogIfReady() : undefined;
  try {
    const cached = await getCachedCatalogSnapshot();
    if (!refreshState.latest || cached.loadedAt > refreshState.latest.loadedAt) {
      refreshState.latest = cached;
    }
  } catch {
    // A cold cache and an unavailable backend can leave nothing to show yet.
  }
  if (live) return (await live)?.snapshot ?? unavailableCatalog;
  return refreshState.latest?.snapshot ?? unavailableCatalog;
}

export const getCatalogForStaticParams = cache(async (): Promise<CatalogSnapshot> =>
  refreshCatalogSnapshot());

export const getCatalogSnapshot = cache(async (): Promise<CatalogSnapshot> => {
  const catalog = await getCatalogForStaticParams();
  // Only request-time rendering can opt out of caching an offline page.
  if (!catalog.available) await connection();
  return catalog;
});

export async function getLiveCatalogData() {
  const { categories, products } = await getCatalogSnapshot();
  return { categories: categories.filter((c) => !c.parentId), products };
}
export async function getLiveBrands() { return (await getCatalogSnapshot()).brands; }
export async function getAllCategories() { return (await getCatalogSnapshot()).categories; }
export async function getCategoriesCatalog() {
  const all = await getAllCategories();
  return {
    all, parents: all.filter((c) => !c.parentId).map((c) => ({
      ...c, subcategories: all.filter((child) => child.parentId === c.id),
    }))
  };
}
export async function getCategoryWithProducts(slug: string) {
  const snapshot = await getCatalogSnapshot();
  const category = snapshot.categories.find((c) => c.slug === slug.toLowerCase().trim()) || null;
  const ids = new Set(category ? [category.id] : []);
  for (let size = -1; size !== ids.size;) {
    size = ids.size;
    for (const c of snapshot.categories) if (c.parentId && ids.has(c.parentId)) ids.add(c.id);
  }
  return {
    category, products: snapshot.products.filter((p) => p.category && ids.has(p.category.id)),
    subcategories: snapshot.categories.filter((c) => category && c.parentId === category.id)
  };
}
export async function getAllTractors(categorySlug?: string) {
  const { categories, products } = await getCatalogSnapshot();
  const filtered = categorySlug ? (await getCategoryWithProducts(categorySlug)).products : products;
  return { categories, products: filtered, totalCount: filtered.length };
}
export async function getProductBySlug(slug: string) {
  const { products } = await getCatalogSnapshot();
  return (
    products.find((product) => product.slug === slug) ||
    products.find((product) => product.id === slug) ||
    products.find((product) => product.previousSlugs?.includes(slug)) ||
    null
  );
}
