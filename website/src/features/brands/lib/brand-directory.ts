import { getBrandItems, type BrandItem } from '@/config/brands';
import type { CatalogSnapshot } from '@/lib/catalog';
import type { DetailedProduct } from '@/types/machinery';

export interface BrandDirectoryEntry extends BrandItem {
  modelCount: number;
  modelPreview: string;
}

export function buildBrandDirectoryItems(
  catalog: CatalogSnapshot,
): BrandDirectoryEntry[] {
  return getBrandItems(catalog.brands).map((brand) => {
    const models = getProductsForBrand(catalog, brand);
    return {
      ...brand,
      modelCount: models.length,
      modelPreview: models.slice(0, 3).map((model) => model.title).join(' · '),
    };
  });
}

export function getProductsForBrand(
  catalog: CatalogSnapshot,
  brand: BrandItem,
) {
  if (!catalog.available) return [];

  const normalize = (value: string) =>
    value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const brandIdentifiers = new Set(
    [brand.id, brand.slug, brand.name].map(normalize).filter(Boolean),
  );
  const containsBrandName = (value: string) => {
    const normalizedValue = ` ${normalize(value)} `;
    return [...brandIdentifiers].some((identifier) =>
      normalizedValue.includes(` ${identifier} `),
    );
  };

  const productMatchesBrand = (product: DetailedProduct) => {
    const productBrand = product.brand;
    if (!productBrand) return false;
    return [productBrand.id, productBrand.slug || '', productBrand.name]
      .map(normalize)
      .some((identifier) => brandIdentifiers.has(identifier));
  };

  // Imported catalogues can represent a manufacturer as a nested category
  // (for example, "KUBOTA Tractor") instead of setting Product.brand.
  const brandCategoryIds = new Set(
    catalog.categories
      .filter((category) => {
        if (!category.parentId) return false;
        const categoryNames = [category.name, category.slug].map(normalize);
        return categoryNames.some((categoryName) =>
          containsBrandName(categoryName),
        );
      })
      .map((category) => category.id),
  );

  // Include every series/model nested under a matched manufacturer category.
  for (let previousSize = -1; previousSize !== brandCategoryIds.size;) {
    previousSize = brandCategoryIds.size;
    for (const category of catalog.categories) {
      if (category.parentId && brandCategoryIds.has(category.parentId)) {
        brandCategoryIds.add(category.id);
      }
    }
  }

  return catalog.products.filter(
    (product) =>
      productMatchesBrand(product) ||
      containsBrandName(product.title) ||
      Boolean(product.category && brandCategoryIds.has(product.category.id)),
  );
}
