import type { CatalogSnapshot } from './catalog';
import { categoryPath } from './catalog-navigation';
/**
 * Unified Search Catalog and Matcher
 * Maps all Categories, Brands/Series, and Machinery Models for Shiva Enterprise
 */

export type SearchItemType = 'category' | 'brand' | 'model';

export interface SearchItem {
  id: string;
  type: SearchItemType;
  title: string;
  subtitle: string;
  productCount?: number;
  categorySlug: string;
  brandName?: string;
  modelCode?: string;
  imageUrl: string;
  href: string;
  keywords: string[];
}

export function buildSearchCatalog(catalog: CatalogSnapshot): SearchItem[] {
  const categories: SearchItem[] = catalog.categories.map((c) => ({
    id: c.id, type: c.parentId ? 'brand' : 'category', title: c.name,
    subtitle: '', productCount: c.productCount,
    categorySlug: c.slug, imageUrl: c.imageUrl || '',
    href: categoryPath(c.slug), keywords: [c.name, c.slug],
  }));
  const products: SearchItem[] = catalog.products.map((p) => ({
    id: p.id, type: 'model', title: p.title,
    subtitle: p.brand?.name || p.category?.name || '',
    categorySlug: p.category?.slug || '', brandName: p.brand?.name, modelCode: p.slug,
    imageUrl: p.images[0]?.url || '', href: `/products/${p.slug}`, keywords: [p.title, p.slug],
  }));
  return [...categories, ...products];
}

/**
 * Intelligent Multi-dimensional Search Matcher
 * Returns ranked results by query relevance
 */
export function searchCatalogItems(
  rawQuery: string,
  limit: number = 8,
  catalog: SearchItem[] = []
): { results: SearchItem[]; exactItem: SearchItem | null; } {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return { results: [], exactItem: null };
  }

  const cleanQuery = query.replace(/[^a-z0-9\u0A80-\u0AFF]/g, '');

  const scoredItems: { item: SearchItem; score: number; }[] = [];

  for (const item of catalog) {
    let score = 0;

    const cleanTitleEn = item.title.toLowerCase().replace(/[^a-z0-9\u0A80-\u0AFF]/g, '');
    const cleanBrand = (item.brandName || '').toLowerCase().replace(/[^a-z0-9\u0A80-\u0AFF]/g, '');
    const cleanModel = (item.modelCode || '').toLowerCase().replace(/[^a-z0-9\u0A80-\u0AFF]/g, '');
    const cleanSlug = item.categorySlug.toLowerCase().replace(/[^a-z0-9\u0A80-\u0AFF]/g, '');

    // 1. Exact match on Model Code (Highest priority!)
    if (cleanModel && cleanModel === cleanQuery) {
      score += 300;
    } else if (cleanModel && cleanModel.startsWith(cleanQuery)) {
      score += 200;
    } else if (cleanModel && cleanModel.includes(cleanQuery)) {
      score += 120;
    }

    // 2. Exact match on Brand Name
    if (cleanBrand && cleanBrand === cleanQuery) {
      score += 250;
    } else if (cleanBrand && cleanBrand.startsWith(cleanQuery)) {
      score += 160;
    } else if (cleanBrand && cleanBrand.includes(cleanQuery)) {
      score += 90;
    }

    // 3. Exact match on Category Slug or Title
    if (cleanSlug === cleanQuery) {
      score += 240;
    }
    if (cleanTitleEn === cleanQuery) {
      score += 220;
    } else if (cleanTitleEn.startsWith(cleanQuery)) {
      score += 140;
    } else if (cleanTitleEn.includes(cleanQuery)) {
      score += 80;
    }

    // 4. Keyword Matches
    for (const kw of item.keywords) {
      const cleanKw = kw.toLowerCase().replace(/[^a-z0-9\u0A80-\u0AFF]/g, '');
      if (cleanKw === cleanQuery) {
        score += 150;
        break;
      } else if (cleanKw.startsWith(cleanQuery)) {
        score += 80;
        break;
      } else if (cleanKw.includes(cleanQuery)) {
        score += 40;
        break;
      }
    }

    // Boost categories slightly if the user specifically typed a generic word like "tractor" or "excavator"
    if (item.type === 'category' && (cleanSlug === cleanQuery || cleanTitleEn === cleanQuery)) {
      score += 50;
    }

    if (score > 0) {
      scoredItems.push({ item, score });
    }
  }

  // Sort descending by score
  scoredItems.sort((a, b) => b.score - a.score);

  const topScored = scoredItems.slice(0, limit).map((s) => s.item);

  // Determine if there is an exact or overwhelming top match (score >= 200)
  const exactItem = scoredItems.length > 0 && scoredItems[0].score >= 180 ? scoredItems[0].item : null;

  return {
    results: topScored,
    exactItem,
  };
}
