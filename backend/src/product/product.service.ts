import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import {
  findCategorySharesForOrganization,
  invalidateSharedCategoryCatalogs,
  linkedCategories,
  linkedCategoryWhere,
  sharedPublicationMemberships,
} from '../catalog/shared-category.js';
import {
  CreateProductInput,
  ProductFilterInput,
  ProductImageInput,
  UpdateProductInput,
} from './dto/product.input.js';

const MAX_HOT_PRODUCTS = 4;

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const include = {
  category: true,
  brand: true,
  series: true,
  images: { orderBy: { sortOrder: 'asc' as const } },
  specSections: {
    orderBy: { sortOrder: 'asc' as const },
    include: { fields: { orderBy: { sortOrder: 'asc' as const } } },
  },
};

const listInclude = {
  category: true,
  brand: true,
  series: true,
  images: { orderBy: { sortOrder: 'asc' as const } },
};

type CategoryLink = ReturnType<typeof linkedCategories>[number];

function sharedProduct<T extends { categoryId: string; organizationId: string }>(
  product: T,
  link: CategoryLink,
  canSetPublication: boolean,
  isHot: boolean,
) {
  return {
    ...product,
    categoryId: link.local.id,
    category: link.local,
    sharedFromOrganization: link.remote.organization.name,
    canSetPublication,
    isHot,
  };
}

function toMediaCreate(image: ProductImageInput, index: number) {
  if (!image.key && !image.externalUrl) {
    throw new BadRequestException(
      'Each product image needs either a key or an externalUrl',
    );
  }
  return {
    key: image.key ?? null,
    externalUrl: image.externalUrl ?? null,
    sortOrder: index,
  };
}

@Injectable()
export class ProductService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogCache: CatalogCacheService,
  ) {}

  async setOrder(organizationId: string, id: string, order: number) {
    if (!Number.isInteger(order) || order < 1 || order > 2147483647) {
      throw new BadRequestException(
        'Order must be a whole number from 1 to 2147483647',
      );
    }
    const categoryId = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const product = await tx.product.findFirst({
        where: { id, organizationId },
        select: { categoryId: true, sortOrder: true },
      });
      if (!product) throw new NotFoundException('Product not found');
      if (product.sortOrder === order) return product.categoryId;
      const conflict = await tx.product.findFirst({
        where: {
          organizationId,
          categoryId: product.categoryId,
          sortOrder: order,
          id: { not: id },
        },
        select: { title: true },
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
      });
      if (conflict)
        throw new ConflictException(`ORDER_TAKEN:${conflict.title}`);
      await tx.product.update({ where: { id }, data: { sortOrder: order } });
      return product.categoryId;
    });
    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [categoryId],
    );
    return true;
  }

  async setPublication(organizationId: string, id: string, live: boolean, userId?: string) {
    const current = await this.prisma.product.findFirst({
      where: { id, organizationId },
      select: { categoryId: true },
    });
    if (!current) {
      if (!userId) throw new NotFoundException('Product not found');
      const [shared] = await this.prisma.product.updateManyAndReturn({
        where: {
          id,
          category: linkedCategoryWhere(organizationId),
          organization: { memberships: { some: { userId } } },
        },
        data: { isPublished: live },
        select: { organizationId: true, categoryId: true },
      });
      if (!shared) throw new NotFoundException('Product not found');
      await invalidateSharedCategoryCatalogs(this.prisma, this.catalogCache, shared.organizationId, [shared.categoryId]);
      return true;
    }
    const result = await this.prisma.product.updateMany({
      where: { id, organizationId },
      data: { isPublished: live },
    });
    if (!result.count) throw new NotFoundException('Product not found');
    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [current.categoryId],
    );
    return true;
  }

  async setHot(organizationId: string, id: string, hot: boolean, replaceId?: string | null) {
    if (replaceId != null && (!hot || replaceId === id)) {
      throw new BadRequestException('Choose a different Hot Product to replace');
    }

    const changed = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const where = { id, organizationId };
      const scope = { category: linkedCategoryWhere(organizationId), organizationId: { not: organizationId } };
      const select = {
        isHot: true,
        isPublished: true,
        images: { select: { key: true, externalUrl: true } },
      } as const;
      const local = await tx.product.findFirst({ where, select });
      const product = local ?? await tx.product.findFirst({ where: { id, ...scope }, select });
      if (!product) throw new NotFoundException('Product not found');
      const selection = { organizationId, productId: id };
      const isHot = local ? local.isHot : Boolean(await tx.sharedHotProduct.findUnique({
        where: { organizationId_productId: selection },
        select: { productId: true },
      }));
      if (isHot === hot) return false;

      if (hot) {
        if (
          !product.isPublished ||
          !product.images.some((image) => image.key?.trim() || image.externalUrl?.trim())
        ) {
          throw new BadRequestException('HOT_PRODUCT_NEEDS_LIVE_IMAGE');
        }
        const [localCount, sharedCount] = await Promise.all([
          tx.product.count({ where: { organizationId, isHot: true } }),
          tx.sharedHotProduct.count({ where: { organizationId, product: scope } }),
        ]);
        const selected = localCount + sharedCount;
        if (selected >= MAX_HOT_PRODUCTS + (replaceId ? 1 : 0)) {
          throw new ConflictException('HOT_PRODUCT_LIMIT');
        }
        if (replaceId) {
          const removed = await tx.product.updateMany({
            where: { id: replaceId, organizationId, isHot: true },
            data: { isHot: false },
          });
          if (!removed.count) {
            const removedShare = await tx.sharedHotProduct.deleteMany({
              where: { organizationId, productId: replaceId, product: scope },
            });
            if (!removedShare.count) throw new ConflictException('HOT_PRODUCT_SELECTION_CHANGED');
          }
        }
      }

      if (local) await tx.product.update({ where, data: { isHot: hot } });
      else if (hot) await tx.sharedHotProduct.create({ data: selection });
      else await tx.sharedHotProduct.deleteMany({ where: selection });
      return true;
    });
    if (changed) await this.catalogCache.invalidateOrganization(organizationId);
    return true;
  }

  async findMany(organizationId: string, filter: ProductFilterInput = {}, userId?: string) {
    const links = (filter.includeShared ?? filter.isHot === true)
      ? linkedCategories(await findCategorySharesForOrganization(this.prisma, organizationId), organizationId)
          .filter(({ local }) => !filter.categoryId || local.id === filter.categoryId)
      : [];
    const local = {
      organizationId,
      categoryId: filter.categoryId ?? undefined,
      isHot: filter.isHot ?? undefined,
    };
    const where: Prisma.ProductWhereInput = {
      ...(links.length ? {
        OR: [
          local,
          ...links.map(({ remote }) => ({
            organizationId: remote.organizationId,
            categoryId: remote.id,
            ...(filter.isHot === true && { sharedHotSelections: { some: { organizationId } } }),
            ...(filter.isHot === false && { sharedHotSelections: { none: { organizationId } } }),
          })),
        ],
      } : local),
      isPublished: filter.isPublished ?? undefined,
      brandId: filter.brandId ?? undefined,
      seriesId: filter.seriesId ?? undefined,
      title: filter.search
        ? { contains: filter.search, mode: 'insensitive' as const }
        : undefined,
    };

    const [items, totalCount] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: filter.includeSpecifications === false ? listInclude : include,
        orderBy: [
          { category: { sortOrder: 'asc' } },
          { category: { name: 'asc' } },
          { categoryId: 'asc' },
          { sortOrder: 'asc' },
          { title: 'asc' },
          { id: 'asc' },
        ],
        skip: filter.skip ?? 0,
        take: filter.take ?? 20,
      }),
      this.prisma.product.count({ where }),
    ]);

    const linksByRemoteId = new Map(links.map((link) => [link.remote.id, link]));
    const sharedItems = items.filter((item) => item.organizationId !== organizationId);
    const [memberships, selected] = await Promise.all([
      sharedPublicationMemberships(this.prisma, userId, sharedItems.map((item) => item.organizationId)),
      sharedItems.length && filter.isHot == null
        ? this.prisma.sharedHotProduct.findMany({
            where: { organizationId, productId: { in: sharedItems.map(({ id }) => id) } },
            select: { productId: true },
          })
        : [],
    ]);
    const starred = new Set(selected.map(({ productId }) => productId));
    return {
      items: items.map((item) => {
        const link = linksByRemoteId.get(item.categoryId);
        return link && link.remote.organizationId === item.organizationId
          ? sharedProduct(item, link, memberships.has(item.organizationId), filter.isHot ?? starred.has(item.id))
          : item;
      }),
      totalCount,
    };
  }

  findOne(organizationId: string, id: string) {
    return this.prisma.product.findFirst({
      where: { id, organizationId },
      include,
    });
  }

  async findSharedOne(organizationId: string, id: string, userId: string) {
    const local = await this.findOne(organizationId, id);
    if (local) return local;

    const links = linkedCategories(await findCategorySharesForOrganization(this.prisma, organizationId), organizationId);
    if (!links.length) return null;
    const product = await this.prisma.product.findFirst({
      where: {
        id,
        OR: links.map(({ remote }) => ({ organizationId: remote.organizationId, categoryId: remote.id })),
      },
      include,
    });
    if (!product) return null;
    const link = links.find(({ remote }) => remote.id === product.categoryId);
    if (!link) return null;
    const [memberships, selection] = await Promise.all([
      sharedPublicationMemberships(this.prisma, userId, [product.organizationId]),
      this.prisma.sharedHotProduct.findUnique({
        where: { organizationId_productId: { organizationId, productId: product.id } },
        select: { productId: true },
      }),
    ]);
    return sharedProduct(product, link, memberships.has(product.organizationId), Boolean(selection));
  }

  private async uniqueSlug(
    organizationId: string,
    title: string,
    excludeId?: string,
  ) {
    const baseSlug = slugify(title);
    let slug = baseSlug;
    let suffix = 1;
    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { organizationId_slug: { organizationId, slug } },
      });
      if (!existing || existing.id === excludeId) break;
      slug = `${baseSlug}-${++suffix}`;
    }
    return slug;
  }

  private async assertAssignment(
    tx: Prisma.TransactionClient,
    organizationId: string,
    { categoryId, brandId, seriesId }: CreateProductInput,
  ) {
    if (!categoryId || !brandId)
      throw new BadRequestException('Choose a category and brand');
    const brand = await tx.brand.findFirst({
      where: {
        id: brandId,
        organizationId,
        categories: { some: { id: categoryId, organizationId } },
      },
      select: { id: true },
    });
    if (!brand)
      throw new BadRequestException('Choose a brand assigned to this category');
    if (
      seriesId &&
      !(await tx.series.findFirst({ where: { id: seriesId, brandId } }))
    ) {
      throw new BadRequestException('Choose a series belonging to this brand');
    }
  }

  async create(organizationId: string, input: CreateProductInput) {
    const slug = await this.uniqueSlug(organizationId, input.title);

    const product = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      await this.assertAssignment(tx, organizationId, input);
      const last = await tx.product.aggregate({
        where: { organizationId, categoryId: input.categoryId },
        _max: { sortOrder: true },
      });
      if (last._max.sortOrder === 2147483647)
        throw new BadRequestException(
          'No order numbers available in this category',
        );
      return tx.product.create({
        data: {
          title: input.title,
          slug,
          categoryId: input.categoryId,
          brandId: input.brandId,
          seriesId: input.seriesId ?? null,
          variant: input.variant ?? null,
          horsepower: input.horsepower ?? null,
          colours: input.colours ?? [],
          descriptionIntro: input.descriptionIntro ?? null,
          specPdfKey: input.specPdfKey ?? null,
          isPublished: input.isPublished ?? true,
          sortOrder: (last._max.sortOrder ?? 0) + 1,
          organizationId,
          images: {
            create: (input.images ?? []).map(toMediaCreate),
          },
          specSections: {
            create: (input.specSections ?? []).map((section, sectionIndex) => ({
              name: section.name,
              sortOrder: sectionIndex,
              fields: {
                create: section.fields.map((field, fieldIndex) => ({
                  key: field.key,
                  value: field.value,
                  sortOrder: fieldIndex,
                })),
              },
            })),
          },
        },
        include,
      });
    });

    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [product.categoryId],
    );
    return product;
  }

  async update(organizationId: string, input: UpdateProductInput) {
    const existing = await this.prisma.product.findFirst({
      where: { id: input.id, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const slug = input.title && input.title !== existing.title
      ? await this.uniqueSlug(organizationId, input.title, input.id)
      : existing.slug;
    const previousSlugs = slug !== existing.slug
      ? [...new Set([...(existing.previousSlugs ?? []), existing.slug].filter((value) => value && value !== slug))]
      : undefined;

    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const current = await tx.product.findFirst({
        where: { id: input.id, organizationId },
        select: { categoryId: true, brandId: true, seriesId: true },
      });
      if (!current) throw new NotFoundException('Product not found');
      if (current.categoryId !== input.categoryId || current.brandId !== input.brandId
        || (input.seriesId && current.seriesId !== input.seriesId)) {
        await this.assertAssignment(tx, organizationId, input);
      }
      let newOrder: number | undefined;
      if (input.categoryId !== current.categoryId) {
        const last = await tx.product.aggregate({
          where: { organizationId, categoryId: input.categoryId },
          _max: { sortOrder: true },
        });
        if (last._max.sortOrder === 2147483647)
          throw new BadRequestException(
            'No order numbers available in this category',
          );
        newOrder = (last._max.sortOrder ?? 0) + 1;
      }
      if (!input.keepSpecifications) await tx.specSection.deleteMany({ where: { productId: input.id } });
      if (!input.keepImages) await tx.media.deleteMany({ where: { productId: input.id } });

      const product = await tx.product.update({
        where: { id: input.id },
        data: {
          title: input.title,
          slug,
          ...(previousSlugs ? { previousSlugs } : {}),
          categoryId: input.categoryId,
          sortOrder: newOrder,
          brandId: input.brandId,
          seriesId:
            input.seriesId ??
            (current.brandId === input.brandId ? undefined : null),
          variant: input.variant ?? null,
          horsepower: input.horsepower ?? null,
          colours: input.colours ?? [],
          descriptionIntro: input.descriptionIntro ?? null,
          specPdfKey: input.specPdfKey,
          isPublished: input.isPublished ?? undefined,
          images: input.keepImages ? undefined : {
            create: (input.images ?? []).map(toMediaCreate),
          },
          specSections: input.keepSpecifications ? undefined : {
            create: (input.specSections ?? []).map((section, sectionIndex) => ({
              name: section.name,
              sortOrder: sectionIndex,
              fields: {
                create: section.fields.map((field, fieldIndex) => ({
                  key: field.key,
                  value: field.value,
                  sortOrder: fieldIndex,
                })),
              },
            })),
          },
        },
        include,
      });
      return { product, categoryIds: [current.categoryId, product.categoryId] };
    });
    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [...new Set(result.categoryIds)],
    );
    return result.product;
  }

  async delete(organizationId: string, id: string) {
    const existing = await this.prisma.product.findFirst({
      where: { id, organizationId },
    });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.product.delete({ where: { id } });
    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [existing.categoryId],
    );
    return true;
  }
}
