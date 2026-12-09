import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { StorageService } from '../storage/storage.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';
import type { LoadedCatalog } from './catalog-cache.service.js';
import {
  findCategorySharesForOrganization,
  findSharedBrandCategoryAssignments,
  linkedCategories,
} from './shared-category.js';

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  sortOrder: number;
  productCount: number;
  imageUrl: string | null;
}

export interface PublicProductImage {
  id: string;
  url: string;
  key: string;
  sortOrder: number;
}

export interface PublicSpecField {
  key: string;
  value: string;
}

export interface PublicSpecSection {
  name: string;
  fields: PublicSpecField[];
}

export interface PublicProduct {
  id: string;
  title: string;
  slug: string;
  previousSlugs: string[];
  isHot: boolean;
  sortOrder: number;
  horsepower: string | null;
  variant: string | null;
  colours: string[];
  series: { id: string; name: string } | null;
  specPdfUrl: string | null;
  descriptionIntro: string | null;
  category: { id: string; name: string; slug: string } | null;
  brand: { id: string; name: string; slug: string } | null;
  images: PublicProductImage[];
  specSections: PublicSpecSection[];
}

export interface PublicBrand {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface PublicCatalogSnapshot {
  available: boolean;
  categories: PublicCategory[];
  products: PublicProduct[];
  brands: PublicBrand[];
}

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly catalogCache: CatalogCacheService,
  ) {}

  async getCatalog(orgSlug: string): Promise<PublicCatalogSnapshot> {
    const unavailable: PublicCatalogSnapshot = {
      available: false,
      categories: [],
      products: [],
      brands: [],
    };

    try {
      return (
        (await this.catalogCache.get(orgSlug, () =>
          this.loadCatalog(orgSlug),
        )) ?? unavailable
      );
    } catch (error) {
      // Failed loads are not cached; a later request can recover immediately.
      const code = error instanceof Error && 'code' in error && typeof error.code === 'string'
        && /^[A-Z0-9_]{2,32}$/.test(error.code) ? error.code : 'unknown error';
      this.logger.warn(`Public catalog load failed (${code})`);
      return unavailable;
    }
  }

  private async loadCatalog(orgSlug: string): Promise<LoadedCatalog | null> {
    this.logger.log(
      `Loading public catalog from PostgreSQL (cache miss): ${orgSlug}`,
    );
    const org = await this.prisma.organization.findUnique({
      where: { slug: orgSlug },
    });
    if (!org) return null;

    const [categoriesRaw, allShares] = await Promise.all([
      this.prisma.category.findMany({
        where: { organizationId: org.id, isPublished: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
      }),
      findCategorySharesForOrganization(this.prisma, org.id),
    ]);

    const categoryById = new Map(
      categoriesRaw.map((category) => [category.id, category]),
    );
    const visibleCategoryIds = new Set(
      categoriesRaw.map((category) => category.id),
    );
    const canonicalCategoryById = new Map(
      categoriesRaw.map((category) => [category.id, category]),
    );
    const participantOrganizationIds = new Set([org.id]);
    const organizationSlugById = new Map([[org.id, org.slug]]);
    const visibleLinks = linkedCategories(allShares, org.id).filter(
      ({ local, remote }) => categoryById.has(local.id) && remote.isPublished,
    );
    for (const { local, remote } of visibleLinks) {
      visibleCategoryIds.add(remote.id);
      canonicalCategoryById.set(
        remote.id,
        categoryById.get(local.id)!,
      );
      participantOrganizationIds.add(remote.organizationId);
      organizationSlugById.set(
        remote.organizationId,
        remote.organization.slug,
      );
    }

    const [productsRaw, brandsRaw, sharedBrandAssignments, sharedStarRows] = await Promise.all([
      this.prisma.product.findMany({
        where: {
          organizationId: { in: [...participantOrganizationIds] },
          categoryId: { in: [...visibleCategoryIds] },
          isPublished: true,
          OR: [{ brandId: null }, { brand: { isPublished: true } }],
        },
        include: {
          category: true,
          brand: true,
          series: true,
          images: { orderBy: { sortOrder: 'asc' } },
          specSections: {
            orderBy: { sortOrder: 'asc' },
            include: { fields: { orderBy: { sortOrder: 'asc' } } },
          },
        },
      }),
      this.prisma.brand.findMany({
        where: { organizationId: org.id, isPublished: true },
        orderBy: { name: 'asc' },
      }),
      findSharedBrandCategoryAssignments(this.prisma, visibleLinks.map(({ remote }) => remote)),
      visibleLinks.length
        ? this.prisma.sharedHotProduct.findMany({
            where: { organizationId: org.id },
            select: { productId: true },
          })
        : [],
    ]);
    const sharedStars = new Set(sharedStarRows.map(({ productId }) => productId));

    const sharedBrands = sharedBrandAssignments.length
      ? await this.prisma.brand.findMany({
          where: {
            id: { in: [...new Set(sharedBrandAssignments.map(({ brandId }) => brandId))] },
            isPublished: true,
          },
          orderBy: { name: 'asc' },
        })
      : [];
    productsRaw.sort((a, b) => {
      const aCategory = canonicalCategoryById.get(a.categoryId);
      const bCategory = canonicalCategoryById.get(b.categoryId);
      return (
        (aCategory?.sortOrder ?? a.category.sortOrder) -
          (bCategory?.sortOrder ?? b.category.sortOrder) ||
        (aCategory?.name ?? a.category.name).localeCompare(
          bCategory?.name ?? b.category.name,
        ) ||
        a.sortOrder - b.sortOrder ||
        a.title.localeCompare(b.title) ||
        a.id.localeCompare(b.id)
      );
    });

    const productSlugCounts = new Map<string, number>();
    for (const product of productsRaw) {
      productSlugCounts.set(
        product.slug,
        (productSlugCounts.get(product.slug) ?? 0) + 1,
      );
    }
    const usedProductSlugs = new Set<string>();
    const publicProductSlugs = new Map<string, string>();
    for (const product of productsRaw) {
      const base =
        product.organizationId === org.id ||
        productSlugCounts.get(product.slug) === 1
          ? product.slug
          : `${product.slug}-${organizationSlugById.get(product.organizationId) ?? 'shared'}`;
      const slug = usedProductSlugs.has(base) ? `${base}-${product.id}` : base;
      usedProductSlugs.add(slug);
      publicProductSlugs.set(product.id, slug);
    }

    const brandsBySlug = new Map<string, (typeof brandsRaw)[number]>();
    for (const brand of brandsRaw) brandsBySlug.set(brand.slug, brand);
    for (const brand of sharedBrands) {
      if (!brandsBySlug.has(brand.slug)) brandsBySlug.set(brand.slug, brand);
    }
    for (const product of productsRaw) {
      if (product.brand && !brandsBySlug.has(product.brand.slug)) {
        brandsBySlug.set(product.brand.slug, product.brand);
      }
    }

    const products: PublicProduct[] = productsRaw.map((p) => {
      const specSections: PublicSpecSection[] = p.specSections.map((s) => ({
        name: s.name,
        fields: s.fields.map((f) => ({ key: f.key, value: f.value })),
      }));

      const horsepower =
        p.horsepower ||
        specSections
          .flatMap((s) => s.fields)
          .find((f) => /horse\s*power|\bhp\b/i.test(f.key))?.value ||
        null;

      const specPdfUrl = p.specPdfKey
        ? this.storageService.getServingUrl(p.specPdfKey)
        : null;

      const images: PublicProductImage[] = p.images
        .map((m) => {
          const url =
            m.externalUrl ||
            (m.key ? this.storageService.getServingUrl(m.key) : '');
          return {
            id: m.id,
            url,
            key: m.key ?? '',
            sortOrder: m.sortOrder,
          };
        })
        .filter((img) => Boolean(img.url));

      const canonicalSlug = publicProductSlugs.get(p.id) ?? p.slug;
      const rawPreviousSlugs = Array.isArray((p as { previousSlugs?: unknown }).previousSlugs)
        ? (p as { previousSlugs: string[] }).previousSlugs
        : [];
      const previousSlugs = rawPreviousSlugs.filter(
        (item) => Boolean(item) && item !== canonicalSlug && !usedProductSlugs.has(item),
      );

      return {
        id: p.id,
        title: p.title,
        slug: canonicalSlug,
        previousSlugs,
        isHot: p.organizationId === org.id ? p.isHot === true : sharedStars.has(p.id),
        sortOrder: p.sortOrder,
        horsepower,
        variant: p.variant || null,
        colours: Array.isArray(p.colours) ? p.colours : [],
        series: p.series ? { id: p.series.id, name: p.series.name } : null,
        specPdfUrl,
        descriptionIntro: p.descriptionIntro || null,
        category: p.category
          ? (() => {
              const canonical =
                canonicalCategoryById.get(p.categoryId) ?? p.category;
              return {
                id: canonical.id,
                name: canonical.name,
                slug: canonical.slug,
              };
            })()
          : null,
        brand: p.brand
          ? (() => {
              const canonical = brandsBySlug.get(p.brand.slug) ?? p.brand;
              return {
                id: canonical.id,
                name: canonical.name,
                slug: canonical.slug,
              };
            })()
          : null,
        images,
        specSections,
      };
    });

    const productCounts = new Map<string, number>();
    for (const product of products) {
      if (product.category) {
        const id = product.category.id;
        productCounts.set(id, (productCounts.get(id) ?? 0) + 1);
      }
    }
    const categories: PublicCategory[] = categoriesRaw.map((row) => {
      return {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description?.trim() || null,
        parentId: null,
        sortOrder: row.sortOrder,
        productCount: productCounts.get(row.id) ?? 0,
        imageUrl: row.imageKey
          ? this.storageService.getServingUrl(row.imageKey)
          : null,
      };
    });

    const brands: PublicBrand[] = [...brandsBySlug.values()].map((b) => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logoUrl: b.logoKey ? this.storageService.getServingUrl(b.logoKey) : null,
    }));

    return {
      organizationId: org.id,
      snapshot: { available: true, categories, products, brands },
    };
  }
}
