import type { CatalogSnapshot } from './catalog';
import type { CategoryWithCount, DetailedProduct } from '@/types/machinery';

export interface CatalogCollection {
  slug?: string;
  id: string;
  name: string;
  description?: string | null;
  href: string;
  imageUrl: string | null;
  logoUrl: string | null;
  products: DetailedProduct[];
  kind: 'category' | 'brand';
}

/** Use saved model copy so category snippets follow edits in the admin panel. */
export function categoryDescription(
  products: readonly DetailedProduct[],
  categoryName: string,
  limit = 260,
): string {
  const saved = products.find((product) => product.descriptionIntro?.trim())?.descriptionIntro;
  const plain = saved?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return 'Browse ' + categoryName + ' models, images and specifications.';
  return plain.length > limit ? plain.slice(0, limit - 1).trimEnd() + '…' : plain;
}

export function buildProductsUrl({
  categorySlug,
  brandSlug,
  query,
  page,
}: {
  categorySlug?: string;
  brandSlug?: string;
  query?: string;
  page?: number;
}): string {
  const params = new URLSearchParams();
  if (categorySlug?.trim()) params.set('category', categorySlug.trim());
  if (brandSlug?.trim()) params.set('brand', brandSlug.trim());
  if (query) params.set('q', query);
  if (page && page > 1) params.set('page', String(page));
  const search = params.toString();
  return search ? `/products?${search}` : '/products';
}

export function categoryPath(slug: string) {
  return buildProductsUrl({ categorySlug: slug });
}

export function brandPath(slug: string) {
  return buildProductsUrl({ brandSlug: slug });
}

function compareCatalogOrder(a: { sortOrder?: number }, b: { sortOrder?: number }) {
  return (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER);
}

export interface CategoryBrandEntry {
  category: CategoryWithCount;
  brandSlug: string;
  brandName: string;
  path: string;
}

/** Category-brand listing routes, propagated upward so parent categories list descendant brand models. */
export function getCategoryBrandEntries(
  catalog: CatalogSnapshot,
): CategoryBrandEntry[] {
  if (!catalog.available) return [];
  const categories = new Map(
    catalog.categories.map((category) => [category.id, category]),
  );
  const brandsByCategory = new Map<
    string,
    Map<string, { slug: string; name: string }>
  >();

  for (const product of catalog.products) {
    if (!product.category || !product.brand) continue;
    const brandSlug = product.brand.slug || product.brand.id;
    if (!brandSlug) continue;
    const categoryBrands = brandsByCategory.get(product.category.id) ?? new Map();
    if (!categoryBrands.has(brandSlug)) {
      categoryBrands.set(brandSlug, {
        slug: brandSlug,
        name: product.brand.name || brandSlug,
      });
    }
    brandsByCategory.set(product.category.id, categoryBrands);
  }

  const entries = new Map<string, CategoryBrandEntry>();
  for (const [id, brands] of brandsByCategory) {
    const category = categories.get(id);
    if (!category) continue;
    const ancestors = getCategoryAncestors(catalog, category);
    for (const parent of [category, ...ancestors]) {
      for (const brand of brands.values()) {
        const path = buildProductsUrl({ categorySlug: parent.slug, brandSlug: brand.slug });
        if (!entries.has(path)) {
          entries.set(path, {
            category: parent,
            brandSlug: brand.slug,
            brandName: brand.name,
            path,
          });
        }
      }
    }
  }

  return [...entries.values()];
}

export function getCategoryAncestors(
  catalog: CatalogSnapshot,
  category: CategoryWithCount,
) {
  const ancestors: CategoryWithCount[] = [];
  const visited = new Set([category.id]);
  let parent = catalog.categories.find((item) => item.id === category.parentId);
  while (parent && !visited.has(parent.id)) {
    ancestors.unshift(parent);
    visited.add(parent.id);
    parent = catalog.categories.find((item) => item.id === parent!.parentId);
  }
  return ancestors;
}

export function getProductCollectionLabels(catalog: CatalogSnapshot, product: DetailedProduct) {
  const category = catalog.categories.find((item) => item.id === product.category?.id);
  const categoryName = category?.name || product.category?.name;
  const labels = category ? getCategoryAncestors(catalog, category).map((item) => item.name) : [];
  if (categoryName) labels.push(categoryName);

  const brandName = product.brand?.name;
  if (brandName) {
    const normalizedCategory = categoryName?.trim().toLowerCase();
    const normalizedBrand = brandName.trim().toLowerCase();
    const sameCollection = normalizedCategory === normalizedBrand ||
      (normalizedCategory === 'case' && normalizedBrand === 'case ih');
    if (!sameCollection) labels.push(brandName);
  }
  return labels;
}

export function getCategoryProducts(
  catalog: CatalogSnapshot,
  categoryId: string,
) {
  if (!catalog.available) return [];
  const ids = new Set([categoryId]);
  for (let previousSize = -1; previousSize !== ids.size;) {
    previousSize = ids.size;
    for (const category of catalog.categories) {
      if (category.parentId && ids.has(category.parentId)) ids.add(category.id);
    }
  }
  return catalog.products
    .filter((product) => product.category && ids.has(product.category.id))
    .sort(compareCatalogOrder);
}

function collectionPhoto(products: DetailedProduct[]) {
  return (
    products.find((product) => product.images.length)?.images[0].url || null
  );
}

export function getCategoryCards(
  catalog: CatalogSnapshot,
): CatalogCollection[] {
  if (!catalog.available) return [];
  return catalog.categories
    .filter((category) => !category.parentId)
    .sort(compareCatalogOrder)
    .map((category) => {
      const products = getCategoryProducts(catalog, category.id);
      return {
        id: category.id,
        slug: category.slug,
        name: category.name,
        description: category.description?.trim() || null,
        href: categoryPath(category.slug),
        imageUrl: category.imageUrl?.trim() || null,
        logoUrl: null,
        products,
        kind: 'category',
      };
    });
}

/** Imported company nodes are real subcategories; new admin products can use Brand records. */
export function getCategoryCollection(catalog: CatalogSnapshot, slug: string) {
  if (!catalog.available) return null;
  const category = catalog.categories.find((item) => item.slug === slug);
  if (!category) return null;
  const products = getCategoryProducts(catalog, category.id);
  const children = catalog.categories
    .filter((item) => item.parentId === category.id)
    .sort(compareCatalogOrder);
  const groups: CatalogCollection[] = children.map((child) => {
    const childProducts = getCategoryProducts(catalog, child.id);
    const imageUrl = child.imageUrl?.trim() || null;
    const brandIds = new Set(
      childProducts.flatMap((product) =>
        product.brand ? [product.brand.id] : [],
      ),
    );
    const brand =
      imageUrl && brandIds.size === 1
        ? catalog.brands.find((item) => brandIds.has(item.id))
        : null;
    return {
      id: child.id,
      slug: child.slug,
      name: child.name,
      href: categoryPath(child.slug),
      imageUrl,
      logoUrl: brand?.logoUrl || null,
      products: childProducts,
      kind: 'category',
    };
  });

  // A child company category already represents the user's company selection.
  // At a root category, also group models assigned directly through Product.brand.
  const directProducts = products.filter(
    (product) => product.category?.id === category.id,
  );
  if (!category.parentId) {
    const brandIds = [
      ...new Set(
        directProducts.flatMap((product) =>
          product.brand ? [product.brand.id] : [],
        ),
      ),
    ];
    for (const id of brandIds) {
      const brand =
        catalog.brands.find((item) => item.id === id) ||
        directProducts.find((product) => product.brand?.id === id)!.brand!;
      const brandProducts = products.filter(
        (product) => product.brand?.id === id,
      );
      // Keep the saved category card and route when it already represents this brand.
      if (groups.some(group => group.kind === 'category' && group.products.length &&
        group.products.every(product => product.brand?.id === id))) continue;
      groups.push({
        id: `brand:${id}`,
        name: brand.name,
        href: buildProductsUrl({ categorySlug: category.slug, brandSlug: brand.slug || brand.id }),
        imageUrl: collectionPhoto(brandProducts),
        logoUrl: catalog.brands.find((item) => item.id === id)?.logoUrl || null,
        products: brandProducts,
        kind: 'brand',
      });
    }
  }
  const groupedIds = new Set(
    groups.flatMap((group) => group.products.map((product) => product.id)),
  );
  return {
    category,
    products,
    groups,
    ancestors: getCategoryAncestors(catalog, category),
    ungroupedProducts: products.filter(
      (product) => !groupedIds.has(product.id),
    ),
  };
}

export function categoryCollectionName(collection: NonNullable<ReturnType<typeof getCategoryCollection>>) {
  return [...collection.ancestors, collection.category].map(category => category.name).join(' / ');
}

export function getBrandCollection(
  catalog: CatalogSnapshot,
  categorySlug: string,
  brandSlug: string,
) {
  const collection = getCategoryCollection(catalog, categorySlug);
  if (!collection) return null;
  const brand =
    catalog.brands.find(
      (item) => item.slug === brandSlug || item.id === brandSlug,
    ) ||
    collection.products.find(
      (product) =>
        product.brand?.slug === brandSlug || product.brand?.id === brandSlug,
    )?.brand;
  if (!brand) return null;
  const products = collection.products.filter(
    (product) => product.brand?.id === brand.id,
  );
  if (!products.length) return null;
  return {
    ...collection,
    brand,
    products,
    logoUrl:
      catalog.brands.find((item) => item.id === brand.id)?.logoUrl || null,
  };
}

export function filterCatalogProducts(
  products: DetailedProduct[],
  query: string,
  brandId = '',
  series = '',
) {
  const search = query.trim().toLocaleLowerCase();
  return products.filter(
    (product) =>
      (!brandId || product.brand?.id === brandId) &&
      (!series || product.series?.name === series) &&
      (!search ||
        [
          product.title,
          product.brand?.name,
          product.series?.name,
          product.variant,
          product.horsepower,
          product.descriptionIntro,
        ].some((value) => value?.toLocaleLowerCase().includes(search))),
  );
}
