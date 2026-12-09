import type { CategoryItem } from '@/config/categories';
import type { Category } from '@/types/machinery';

/** Adapt saved categories for the homepage; missing media stays missing. */
export function toCategoryItems(categories: readonly Category[]): CategoryItem[] {
  return categories.map((category) => ({
    name: category.name,
    slug: category.slug,
    group: /agri|farm|tractor|harvest|tiller|implement|rice|transplant|cultivat|seed|plough|plow/i
      .test(`${category.name} ${category.slug}`) ? 'agriculture' : 'construction',
    imageUrl: category.imageUrl?.trim() || null,
  }));
}
