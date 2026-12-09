import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import {
  categorySharingTableAvailable,
  findCategorySharesForCategories,
  invalidateOrganizationCatalogs,
  invalidateSharedCategoryCatalogs,
} from '../catalog/shared-category.js';
import type { Prisma } from '../generated/prisma/client.js';
import { createHash } from 'node:crypto';
import {
  CategoryFilterInput,
  CreateCategoryInput,
  ReorderCategoriesInput,
  UpdateCategoryInput,
} from './dto/category.input.js';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeDescription(
  description?: string | null,
): string | null | undefined {
  if (description === undefined) return undefined;
  const trimmed = description?.trim();
  return trimmed ? trimmed : null;
}

@Injectable()
export class CategoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogCache: CatalogCacheService,
  ) {}

  findOptions(organizationId: string) {
    return this.prisma.category.findMany({
      where: { organizationId },
      select: { id: true, name: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    });
  }

  async findSharingOptions(
    userId: string,
    organizationId: string,
    categoryId?: string,
  ) {
    const membershipOrganizations = await this.prisma.organization.findMany({
      where: { memberships: { some: { userId } }, id: { not: organizationId } },
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    });

    if (categoryId) {
      const category = await this.prisma.category.findFirst({
        where: { id: categoryId, organizationId },
        select: { id: true },
      });
      if (!category) throw new NotFoundException('Category not found');
    }

    const available = await categorySharingTableAvailable(this.prisma);
    if (!available) {
      return {
        available: false,
        organizations: membershipOrganizations,
        selectedOrganizationIds: [],
        canManageSharing: false,
        sharedFromOrganization: null,
      };
    }

    if (!categoryId) {
      return {
        available: true,
        organizations: membershipOrganizations,
        selectedOrganizationIds: [],
        canManageSharing: true,
        sharedFromOrganization: null,
      };
    }

    const shares = await findCategorySharesForCategories(
      this.prisma,
      organizationId,
      [categoryId],
    );
    const incomingShare = shares.find(
      (share) => share.targetCategoryId === categoryId,
    );
    if (incomingShare) {
      return {
        available: true,
        organizations: membershipOrganizations,
        selectedOrganizationIds: [],
        canManageSharing: false,
        sharedFromOrganization: incomingShare.sourceCategory.organization,
      };
    }

    const outgoingShares = shares.filter(
      (share) => share.sourceCategoryId === categoryId,
    );
    const organizationsById = new Map(
      membershipOrganizations.map((organization) => [
        organization.id,
        organization,
      ]),
    );
    for (const share of outgoingShares) {
      organizationsById.set(
        share.targetCategory.organizationId,
        share.targetCategory.organization,
      );
    }
    return {
      available: true,
      organizations: [...organizationsById.values()].sort((a, b) =>
        a.name.localeCompare(b.name),
      ),
      selectedOrganizationIds: outgoingShares.map(
        (share) => share.targetCategory.organizationId,
      ),
      canManageSharing: true,
      sharedFromOrganization: null,
    };
  }

  findOne(organizationId: string, id: string) {
    return this.prisma.category.findFirst({ where: { id, organizationId } });
  }

  async findMany(organizationId: string, filter: CategoryFilterInput = {}) {
    const where = {
      organizationId,
      isPublished: filter.isPublished ?? undefined,
      name: filter.search
        ? { contains: filter.search, mode: 'insensitive' as const }
        : undefined,
    };

    const [items, totalCount] = await Promise.all([
      this.prisma.category.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
        skip: filter.skip ?? 0,
        take: filter.take ?? 20,
      }),
      this.prisma.category.count({ where }),
    ]);

    return { items, totalCount };
  }

  countProducts(organizationId: string, categoryId: string) {
    return findCategorySharesForCategories(this.prisma, organizationId, [
      categoryId,
    ]).then((shares) => {
      const categoryIds = new Set([categoryId]);
      const organizationIds = new Set([organizationId]);
      for (const share of shares) {
        categoryIds.add(share.sourceCategoryId);
        categoryIds.add(share.targetCategoryId);
        organizationIds.add(share.sourceCategory.organizationId);
        organizationIds.add(share.targetCategory.organizationId);
      }
      return this.prisma.product.count({
        where: {
          categoryId: { in: [...categoryIds] },
          organizationId: { in: [...organizationIds] },
        },
      });
    });
  }

  async setPublication(organizationId: string, id: string, live: boolean) {
    await this.assertOwnedCategory(organizationId, id);
    await this.prisma.category.update({
      where: { id },
      data: { isPublished: live },
    });
    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [id],
    );
    return true;
  }

  async setOrder(organizationId: string, id: string, order: number) {
    if (!Number.isInteger(order) || order < 1 || order > 2147483647) {
      throw new BadRequestException(
        'Order must be a whole number from 1 to 2147483647',
      );
    }
    await this.prisma.$transaction(async (tx) => {
      // Serialize order changes across all instances for the same organization.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const category = await tx.category.findFirst({
        where: { id, organizationId },
        select: { sortOrder: true },
      });
      if (!category) throw new NotFoundException('Category not found');
      if (category.sortOrder === order) return;
      const conflict = await tx.category.findFirst({
        where: { organizationId, sortOrder: order, id: { not: id } },
        select: { name: true },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      });
      if (conflict) throw new ConflictException(`ORDER_TAKEN:${conflict.name}`);
      await tx.category.update({ where: { id }, data: { sortOrder: order } });
    });
    await invalidateSharedCategoryCatalogs(
      this.prisma,
      this.catalogCache,
      organizationId,
      [id],
    );
    return true;
  }

  async create(
    organizationId: string,
    input: CreateCategoryInput,
    userId?: string,
  ) {
    const name = input.name.trim();
    if (!name) throw new BadRequestException('Category name is required');
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      await this.assertUniqueName(tx, organizationId, name);

      const baseSlug = slugify(name) || 'category';
      let slug = baseSlug;
      let suffix = 1;
      while (
        await tx.category.findUnique({
          where: { organizationId_slug: { organizationId, slug } },
        })
      ) {
        slug = `${baseSlug}-${++suffix}`;
      }

      const category = await tx.category.create({
        data: {
          name,
          slug,
          description: normalizeDescription(input.description) ?? null,
          imageKey: input.imageKey,
          sortOrder: await this.nextOrder(tx, organizationId),
          organizationId,
        },
      });
      const organizationIds = new Set([organizationId]);
      if (input.shareToOrganizationIds !== undefined) {
        for (const id of await this.syncSharing(
          tx,
          userId,
          organizationId,
          category,
          input.shareToOrganizationIds,
        )) {
          organizationIds.add(id);
        }
      }
      return { category, organizationIds: [...organizationIds] };
    });
    await invalidateOrganizationCatalogs(
      this.catalogCache,
      result.organizationIds,
    );
    return result.category;
  }

  async update(
    organizationId: string,
    input: UpdateCategoryInput,
    userId?: string,
  ) {
    const name = input.name?.trim();
    if (name === '') throw new BadRequestException('Category name is required');
    const description = normalizeDescription(input.description);
    const result = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const existing = await tx.category.findFirst({
        where: { id: input.id, organizationId },
      });
      if (!existing) throw new NotFoundException('Category not found');

      const incomingShare = await tx.categoryShare.findUnique({
        where: { targetCategoryId: input.id },
      });
      if (
        incomingShare &&
        ((name !== undefined && name !== existing.name.trim()) ||
          (description !== undefined &&
            description !== normalizeDescription(existing.description)) ||
          (input.imageKey !== undefined &&
            input.imageKey !== existing.imageKey))
      ) {
        throw new BadRequestException(
          'Category details are managed by the source organization',
        );
      }

      const beforeShares = await findCategorySharesForCategories(
        tx,
        organizationId,
        [input.id],
      );
      const affectedOrganizations = new Set([organizationId]);
      for (const share of beforeShares) {
        affectedOrganizations.add(share.sourceCategory.organizationId);
        affectedOrganizations.add(share.targetCategory.organizationId);
      }

      if (
        name !== undefined &&
        name.toLowerCase() !== existing.name.trim().toLowerCase()
      ) {
        await this.assertUniqueName(tx, organizationId, name, input.id);
      }

      const category = await tx.category.update({
        where: { id: input.id },
        data: {
          name,
          description,
          sortOrder: input.sortOrder,
          imageKey: input.imageKey,
        },
      });
      if (
        name !== undefined ||
        description !== undefined ||
        input.imageKey !== undefined
      ) {
        await this.syncLinkedCategoryDetails(tx, organizationId, category, {
          name,
          description,
          imageKey: input.imageKey,
        });
      }
      if (input.shareToOrganizationIds !== undefined) {
        for (const id of await this.syncSharing(
          tx,
          userId,
          organizationId,
          category,
          input.shareToOrganizationIds,
        )) {
          affectedOrganizations.add(id);
        }
      }
      return { category, organizationIds: [...affectedOrganizations] };
    });
    await invalidateOrganizationCatalogs(
      this.catalogCache,
      result.organizationIds,
    );
    return result.category;
  }

  previewDeletion(organizationId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      return this.loadDeletionPreview(tx, organizationId, id);
    });
  }

  async delete(organizationId: string, id: string, previewToken?: string) {
    const affectedOrganizations = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const category = await tx.category.findFirst({
        where: { id, organizationId },
      });
      if (!category) throw new NotFoundException('Category not found');
      const shares = await findCategorySharesForCategories(tx, organizationId, [
        id,
      ]);
      const affected = new Set([organizationId]);
      const mirrorIds: string[] = [];
      for (const share of shares) {
        affected.add(share.sourceCategory.organizationId);
        affected.add(share.targetCategory.organizationId);
        if (share.sourceCategoryId === id && share.targetCategoryIsMirror)
          mirrorIds.push(share.targetCategoryId);
      }
      if (previewToken != null) {
        const preview = await this.loadDeletionPreview(tx, organizationId, id);
        if (preview.token !== previewToken) {
          throw new ConflictException(
            'Category contents changed. Review the updated list before deleting.',
          );
        }

        // Product media records and specifications follow their existing database cascades.
        await tx.product.deleteMany({
          where: {
            organizationId,
            id: { in: preview.products.map((product) => product.id) },
          },
        });
        await tx.category.delete({ where: { id } });
      } else {
        if (await tx.product.count({ where: { categoryId: id } })) {
          throw new ConflictException(
            'Cannot delete a category that has products',
          );
        }
        await tx.category.delete({ where: { id } });
      }

      for (const mirrorId of mirrorIds) {
        await this.removeUnusedMirror(tx, mirrorId);
      }
      return [...affected];
    });
    await invalidateOrganizationCatalogs(
      this.catalogCache,
      affectedOrganizations,
    );
    return true;
  }

  private async loadDeletionPreview(
    tx: Prisma.TransactionClient,
    organizationId: string,
    id: string,
  ) {
    const category = await tx.category.findFirst({
      where: { id, organizationId },
      select: { id: true, name: true },
    });
    if (!category) throw new NotFoundException('Category not found');

    const products = await tx.product.findMany({
      where: { organizationId, categoryId: id },
      select: { id: true, title: true, categoryId: true },
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }, { id: 'asc' }],
    });
    const token = createHash('sha256')
      .update(JSON.stringify({ organizationId, id, category, products }))
      .digest('hex');
    return { token, category, products };
  }

  async moveCategory(
    organizationId: string,
    earlierId: string,
    laterId: string,
  ) {
    const moved = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const categories = await tx.category.findMany({
        where: { organizationId },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
        select: { id: true, sortOrder: true },
      });
      const index = categories.findIndex(
        (category) => category.id === earlierId,
      );
      if (index < 0 || categories[index + 1]?.id !== laterId) return false;

      const orders = categories.map((category) => category.sortOrder);
      const needsRenumbering =
        orders[0] < 1 || new Set(orders).size !== orders.length;
      [categories[index], categories[index + 1]] = [
        categories[index + 1],
        categories[index],
      ];
      for (const [position, category] of categories.entries()) {
        const sortOrder = needsRenumbering ? position + 1 : orders[position];
        if (category.sortOrder !== sortOrder) {
          await tx.category.update({
            where: { id: category.id },
            data: { sortOrder },
          });
        }
      }
      return true;
    });
    if (moved) await this.catalogCache.invalidateOrganization(organizationId);
    return moved;
  }

  async reorder(organizationId: string, input: ReorderCategoriesInput) {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const categories = await tx.category.findMany({
        where: { id: { in: input.orderedIds }, organizationId },
        select: { id: true },
      });
      if (categories.length !== input.orderedIds.length) {
        throw new BadRequestException(
          'Category IDs must be unique and belong to this organization',
        );
      }
      for (const [index, id] of input.orderedIds.entries()) {
        await tx.category.update({
          where: { id },
          data: { sortOrder: index + 1 },
        });
      }
    });
    await this.catalogCache.invalidateOrganization(organizationId);
    return true;
  }

  private async syncSharing(
    tx: Prisma.TransactionClient,
    userId: string | undefined,
    organizationId: string,
    category: {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      imageKey: string | null;
      sortOrder: number;
      isPublished: boolean;
    },
    requestedOrganizationIds: string[],
  ) {
    if (!userId)
      throw new ForbiddenException(
        'A user identity is required to share categories',
      );
    if (!(await categorySharingTableAvailable(tx))) {
      throw new BadRequestException(
        'Category sharing is unavailable until its database migration is applied',
      );
    }
    const targetOrganizationIds = [...new Set(requestedOrganizationIds)];
    if (targetOrganizationIds.includes(organizationId)) {
      throw new BadRequestException(
        'Choose another organization for category sharing',
      );
    }

    const incoming = await tx.categoryShare.findUnique({
      where: { targetCategoryId: category.id },
    });
    if (incoming)
      throw new BadRequestException('A shared category cannot be shared again');

    const currentShares = await tx.categoryShare.findMany({
      where: { sourceCategoryId: category.id },
      include: { targetCategory: true },
    });
    const alreadySharedOrganizationIds = new Set(
      currentShares.map((share) => share.targetCategory.organizationId),
    );
    const organizationIdsToAdd = targetOrganizationIds.filter(
      (id) => !alreadySharedOrganizationIds.has(id),
    );
    if (organizationIdsToAdd.length) {
      const memberships = await tx.organization.findMany({
        where: {
          id: { in: organizationIdsToAdd },
          memberships: { some: { userId } },
        },
        select: { id: true },
      });
      if (memberships.length !== organizationIdsToAdd.length) {
        throw new ForbiddenException(
          'You can share categories only with organizations you belong to',
        );
      }
    }

    const currentByOrganization = new Map(
      currentShares.map((share) => [
        share.targetCategory.organizationId,
        share,
      ]),
    );
    const keepIds = new Set(targetOrganizationIds);
    const affectedOrganizationIds = new Set<string>();

    for (const share of currentShares) {
      const targetOrgId = share.targetCategory.organizationId;
      if (keepIds.has(targetOrgId)) continue;
      await tx.categoryShare.delete({
        where: {
          sourceCategoryId_targetCategoryId: {
            sourceCategoryId: share.sourceCategoryId,
            targetCategoryId: share.targetCategoryId,
          },
        },
      });
      affectedOrganizationIds.add(targetOrgId);
      if (share.targetCategoryIsMirror) {
        await this.removeUnusedMirror(tx, share.targetCategoryId);
      }
    }

    for (const targetOrganizationId of targetOrganizationIds) {
      const existingShare = currentByOrganization.get(targetOrganizationId);
      if (existingShare) continue;

      const targetCategory = await tx.category.findFirst({
        where: {
          organizationId: targetOrganizationId,
          OR: [
            { slug: category.slug },
            { name: { equals: category.name, mode: 'insensitive' } },
          ],
        },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      });

      let resolvedTarget = targetCategory;
      let isMirror = false;
      if (!resolvedTarget) {
        const baseSlug = slugify(category.name) || 'category';
        let slug = baseSlug;
        let suffix = 1;
        while (
          await tx.category.findUnique({
            where: {
              organizationId_slug: {
                organizationId: targetOrganizationId,
                slug,
              },
            },
          })
        ) {
          slug = `${baseSlug}-${++suffix}`;
        }
        resolvedTarget = await tx.category.create({
          data: {
            name: category.name,
            slug,
            description: category.description,
            imageKey: category.imageKey,
            sortOrder: await this.nextOrder(tx, targetOrganizationId),
            // Sharing is explicit; a new mirror starts live in its destination.
            isPublished: true,
            organizationId: targetOrganizationId,
          },
        });
        isMirror = true;
      }

      const alreadyLinked = await tx.categoryShare.findFirst({
        where: {
          OR: [
            { targetCategoryId: resolvedTarget.id },
            { sourceCategoryId: resolvedTarget.id },
          ],
        },
      });
      if (alreadyLinked) {
        if (isMirror)
          await tx.category.delete({ where: { id: resolvedTarget.id } });
        throw new BadRequestException(
          `"${resolvedTarget.name}" is already linked to another shared category`,
        );
      }

      await tx.categoryShare.create({
        data: {
          sourceCategoryId: category.id,
          targetCategoryId: resolvedTarget.id,
          targetCategoryIsMirror: isMirror,
        },
      });
      await this.syncLinkedCategoryDetails(tx, organizationId, category, {
        name: category.name,
        description: category.description,
        imageKey: category.imageKey,
      });
      affectedOrganizationIds.add(targetOrganizationId);
    }
    return [...affectedOrganizationIds];
  }

  private async removeUnusedMirror(tx: Prisma.TransactionClient, categoryId: string) {
    if (await tx.product.count({ where: { categoryId } })) return;

    // Sharing can be enabled on a legacy catalog before the brand assignment migration.
    const [schema] = await tx.$queryRaw<{ hasBrandLinks: boolean }[]>
      `SELECT to_regclass('"_BrandCategories"') IS NOT NULL AS "hasBrandLinks"`;
    if (schema?.hasBrandLinks && await tx.category.count({
      where: { id: categoryId, brands: { some: {} } },
    })) return;

    await tx.category.deleteMany({ where: { id: categoryId } });
  }

  private async syncLinkedCategoryDetails(
    tx: Prisma.TransactionClient,
    organizationId: string,
    category: {
      id: string;
      name: string;
      description: string | null;
      imageKey: string | null;
    },
    values: {
      name?: string;
      description?: string | null;
      imageKey?: string | null;
    },
  ) {
    const shares = await findCategorySharesForCategories(tx, organizationId, [
      category.id,
    ]);
    if (!shares.length) return;
    const linkedIds = new Set<string>([category.id]);
    for (const share of shares) {
      linkedIds.add(share.sourceCategoryId);
      linkedIds.add(share.targetCategoryId);
    }
    const linked = await tx.category.findMany({
      where: { id: { in: [...linkedIds] } },
    });
    for (const peer of linked) {
      if (peer.id === category.id) continue;
      if (
        values.name !== undefined &&
        values.name.toLowerCase() !== peer.name.trim().toLowerCase()
      ) {
        await this.assertUniqueName(
          tx,
          peer.organizationId,
          values.name,
          peer.id,
        );
      }
      await tx.category.update({
        where: { id: peer.id },
        data: {
          name: values.name,
          description: values.description,
          imageKey: values.imageKey,
        },
      });
    }
  }

  private async assertUniqueName(
    tx: Prisma.TransactionClient,
    organizationId: string,
    name: string,
    excludeId?: string,
  ) {
    const matches = await tx.$queryRaw<{ name: string }[]>`
      SELECT "name" FROM "Category"
      WHERE "organizationId" = ${organizationId} AND lower(btrim("name")) = lower(${name})
        AND "id" <> ${excludeId ?? ''}
      ORDER BY "id"
      LIMIT 1
    `;
    const [match] = matches;
    if (match) {
      throw new ConflictException(`"${match.name}" already exists.`);
    }
  }

  private async nextOrder(
    tx: Prisma.TransactionClient,
    organizationId: string,
  ) {
    const { _max } = await tx.category.aggregate({
      where: { organizationId },
      _max: { sortOrder: true },
    });
    if (_max.sortOrder === 2147483647)
      throw new BadRequestException(
        'No order numbers available in this catalog',
      );
    return (_max.sortOrder ?? 0) + 1;
  }

  private async assertOwnedCategory(
    organizationId: string,
    id: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const category = await db.category.findFirst({
      where: { id, organizationId },
    });
    if (!category)
      throw new BadRequestException(
        'Category does not belong to this organization',
      );
    return category;
  }
}
