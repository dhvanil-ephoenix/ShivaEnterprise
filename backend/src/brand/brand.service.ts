import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import {
  catalogSharingOrganizationIds,
  findSharedBrandCategoryAssignments,
  findCategorySharesForOrganization,
  invalidateOrganizationCatalogs,
  linkedCategories,
  linkedCategoryWhere,
  sharedPublicationMemberships,
} from '../catalog/shared-category.js';
import { BrandFilterInput, CreateBrandInput, UpdateBrandInput } from './dto/brand.input.js';

import type { Prisma } from '../generated/prisma/client.js';

const include = { categories: { select: { id: true, name: true }, orderBy: { name: 'asc' as const } } };

function missingBrandCategoryTable(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'P2021'
    && error.message.includes('_BrandCategories');
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class BrandService {
  private legacyCategoriesUntil = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogCache: CatalogCacheService,
  ) {}

  async findAll(organizationId: string, includeShared = true, userId?: string) {
    const local = await this.readBrands(organizationId, {
      where: { organizationId },
      orderBy: { name: 'asc' },
    });
    if (!includeShared) return local;
    return [...local, ...await this.readSharedBrands(organizationId, userId)];
  }

  async findOne(organizationId: string, id: string) {
    const [brand] = await this.readBrands(organizationId, { where: { id, organizationId }, take: 1 });
    return brand ?? null;
  }

  async findMany(organizationId: string, filter: BrandFilterInput = {}, userId?: string) {
    const brands = await this.findAll(organizationId, filter.includeShared !== false, userId);
    const matching = brands
      .filter((brand) => !filter.search || brand.name.toLowerCase().includes(filter.search.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
    const skip = filter.skip ?? 0;
    const take = filter.take ?? 20;
    return { items: matching.slice(skip, skip + take), totalCount: matching.length };
  }

  private async readSharedBrands(organizationId: string, userId?: string) {
    const links = linkedCategories(
      await findCategorySharesForOrganization(this.prisma, organizationId),
      organizationId,
    );
    if (!links.length) return [];

    const linksByRemoteCategory = new Map(links.map((link) => [link.remote.id, link]));
    const remoteOrganizations = new Map(links.map(({ remote }) => [remote.organizationId, remote.organization]));
    const assignments = await findSharedBrandCategoryAssignments(this.prisma, links.map(({ remote }) => remote));
    const brandIdsByOrganization = new Map<string, Set<string>>();
    const categoriesByBrandId = new Map<string, Map<string, { id: string; name: string }>>();
    for (const assignment of assignments) {
      const link = linksByRemoteCategory.get(assignment.categoryId);
      if (!link) continue;
      const brandIds = brandIdsByOrganization.get(assignment.organizationId) ?? new Set<string>();
      brandIds.add(assignment.brandId);
      brandIdsByOrganization.set(assignment.organizationId, brandIds);
      const categories = categoriesByBrandId.get(assignment.brandId) ?? new Map();
      categories.set(link.local.id, {
        id: link.local.id,
        name: link.local.name,
      });
      categoriesByBrandId.set(assignment.brandId, categories);
    }

    const memberships = await sharedPublicationMemberships(this.prisma, userId, [...brandIdsByOrganization.keys()]);
    const shared = await Promise.all([...brandIdsByOrganization].map(async ([sourceOrganizationId, ids]) => {
      const source = remoteOrganizations.get(sourceOrganizationId);
      if (!source) return [];
      const brands = await this.prisma.brand.findMany({
        where: { organizationId: sourceOrganizationId, id: { in: [...ids] } },
        orderBy: { name: 'asc' },
      });
      return brands
        .filter((brand) => categoriesByBrandId.has(brand.id))
        .map((brand) => ({
          ...brand,
          categories: [...(categoriesByBrandId.get(brand.id)?.values() ?? [])],
          sharedFromOrganization: source.name,
          sharedFromOrganizationId: sourceOrganizationId,
          canSetPublication: memberships.has(sourceOrganizationId),
        }));
    }));
    return shared.flat();
  }

  async setPublication(organizationId: string, id: string, live: boolean, userId: string) {
    const [brand] = await this.prisma.brand.updateManyAndReturn({
      where: {
        id,
        OR: [
          { organizationId },
          {
            organization: { memberships: { some: { userId } } },
            categories: { some: linkedCategoryWhere(organizationId) },
          },
        ],
      },
      data: { isPublished: live },
      select: { organizationId: true },
    });
    if (!brand) throw new NotFoundException('Brand not found');
    const catalogs = await catalogSharingOrganizationIds(this.prisma, brand.organizationId);
    await invalidateOrganizationCatalogs(this.catalogCache, catalogs);
    return true;
  }

  private async readBrands(
    organizationId: string,
    query: Pick<Prisma.BrandFindManyArgs, 'where' | 'orderBy' | 'skip' | 'take'>,
  ) {
    if (Date.now() >= this.legacyCategoriesUntil) {
      try {
        return await this.prisma.brand.findMany({ ...query, include });
      } catch (error) {
        if (!missingBrandCategoryTable(error)) throw error;
        this.legacyCategoriesUntil = Date.now() + 60_000;
      }
    }

    const brands = await this.prisma.brand.findMany(query);
    if (!brands.length) return [];
    const assignments = await this.prisma.product.findMany({
      where: { organizationId, brandId: { in: brands.map(({ id }) => id) }, category: { organizationId } },
      distinct: ['brandId', 'categoryId'],
      select: { brandId: true, category: { select: { id: true, name: true } } },
      orderBy: { category: { name: 'asc' } },
    });
    const byBrand = new Map<string, { id: string; name: string }[]>();
    for (const { brandId, category } of assignments) {
      if (!brandId) continue;
      const current = byBrand.get(brandId);
      if (current) current.push(category);
      else byBrand.set(brandId, [category]);
    }
    return brands.map(brand => ({ ...brand, categories: byBrand.get(brand.id) ?? [] }));
  }

  findSeries(organizationId: string, brandId: string) {
    return this.prisma.series.findMany({
      where: { brandId, brand: { organizationId } },
      orderBy: { name: 'asc' },
    });
  }

  private async categoryRefs(tx: Prisma.TransactionClient, organizationId: string, ids: string[]) {
    if (!ids?.length || await tx.category.count({ where: { organizationId, id: { in: ids } } }) !== ids.length) {
      throw new BadRequestException('Choose at least one valid category from this organization');
    }
    return ids.map(id => ({ id }));
  }

  async create(organizationId: string, input: CreateBrandInput) {
    const brand = await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const categories = await this.categoryRefs(tx, organizationId, input.categoryIds);
      const baseSlug = slugify(input.name) || 'brand';
      let slug = baseSlug;
      let suffix = 1;
      while (await tx.brand.findUnique({ where: { organizationId_slug: { organizationId, slug } } })) {
        slug = `${baseSlug}-${++suffix}`;
      }
      return tx.brand.create({
        data: { name: input.name, slug, logoKey: input.logoKey, organizationId, categories: { connect: categories } },
        include,
      });
    });
    await invalidateOrganizationCatalogs(this.catalogCache, await catalogSharingOrganizationIds(this.prisma, organizationId));
    return brand;
  }

  async update(organizationId: string, input: UpdateBrandInput) {
    const { brand, catalogs } = await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const existing = await tx.brand.findFirst({ where: { id: input.id, organizationId } });
      if (!existing) throw new NotFoundException('Brand not found');
      const categories = input.categoryIds == null ? undefined : await this.categoryRefs(tx, organizationId, input.categoryIds);
      if (categories && await tx.product.count({
        where: { organizationId, brandId: input.id, categoryId: { notIn: input.categoryIds } },
      })) {
        throw new ConflictException('Move the products using this brand before removing their category');
      }
      const catalogs = await catalogSharingOrganizationIds(tx, organizationId);
      const brand = await tx.brand.update({
        where: { id: input.id },
        data: { name: input.name, logoKey: input.logoKey, categories: categories && { set: categories } },
        include,
      });
      return { brand, catalogs };
    });
    await invalidateOrganizationCatalogs(this.catalogCache, catalogs);
    return brand;
  }

  async delete(organizationId: string, id: string) {
    await this.prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const existing = await tx.brand.findFirst({ where: { id, organizationId } });
      if (!existing) {
        throw new NotFoundException('Brand not found');
      }

      const productCount = await tx.product.count({
        where: { brandId: id },
      });
      if (productCount > 0) {
        throw new ConflictException('Cannot delete a brand that has products');
      }

      await tx.brand.delete({ where: { id } });
    });
    await invalidateOrganizationCatalogs(this.catalogCache, await catalogSharingOrganizationIds(this.prisma, organizationId));
    return true;
  }
}
