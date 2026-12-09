import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';

type CatalogDb = PrismaService | Prisma.TransactionClient;

function isMissingCategoryShareTable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as {
    code?: unknown;
    message?: unknown;
    meta?: { code?: unknown; table?: unknown; modelName?: unknown };
  };
  const message =
    typeof candidate.message === 'string' ? candidate.message : '';
  const table = String(
    candidate.meta?.table ?? candidate.meta?.modelName ?? '',
  );
  return (
    (candidate.code === 'P2021' &&
      (table.includes('CategoryShare') || message.includes('CategoryShare'))) ||
    (candidate.code === 'P2010' &&
      candidate.meta?.code === '42P01' &&
      message.includes('CategoryShare'))
  );
}

function isMissingBrandCategoryTable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as {
    code?: unknown;
    message?: unknown;
    meta?: { code?: unknown; table?: unknown; modelName?: unknown };
  };
  const message = typeof candidate.message === 'string' ? candidate.message : '';
  const table = String(candidate.meta?.table ?? candidate.meta?.modelName ?? '');
  return (
    (candidate.code === 'P2021' &&
      (table.includes('_BrandCategories') || message.includes('_BrandCategories'))) ||
    (candidate.code === 'P2010' &&
      candidate.meta?.code === '42P01' &&
      message.includes('_BrandCategories'))
  );
}

export async function categorySharingTableAvailable(
  db: CatalogDb,
): Promise<boolean> {
  try {
    await db.categoryShare.findFirst({ select: { sourceCategoryId: true } });
    return true;
  } catch (error) {
    if (isMissingCategoryShareTable(error)) return false;
    throw error;
  }
}

export async function findCategorySharesForOrganization(
  db: CatalogDb,
  organizationId: string,
) {
  try {
    return await db.categoryShare.findMany({
      where: {
        OR: [
          { sourceCategory: { organizationId } },
          { targetCategory: { organizationId } },
        ],
      },
      include: {
        sourceCategory: { include: { organization: true } },
        targetCategory: { include: { organization: true } },
      },
    });
  } catch (error) {
    if (isMissingCategoryShareTable(error)) return [];
    throw error;
  }
}

export async function findCategorySharesForCategories(
  db: CatalogDb,
  organizationId: string,
  categoryIds: string[],
) {
  if (categoryIds.length === 0) return Promise.resolve([]);
  try {
    return await db.categoryShare.findMany({
      where: {
        OR: [
          { sourceCategory: { organizationId, id: { in: categoryIds } } },
          { targetCategory: { organizationId, id: { in: categoryIds } } },
        ],
      },
      include: {
        sourceCategory: { include: { organization: true } },
        targetCategory: { include: { organization: true } },
      },
    });
  } catch (error) {
    if (isMissingCategoryShareTable(error)) return [];
    throw error;
  }
}

export async function findSharedBrandCategoryAssignments(
  db: CatalogDb,
  categories: { id: string; organizationId: string }[],
) {
  if (!categories.length) return [];
  const scopeByCategoryId = new Map(
    categories.map(({ id, organizationId }) => [id, organizationId]),
  );
  const scopes = categories.map(({ id, organizationId }) => ({
    organizationId,
    categoryId: id,
  }));

  try {
    const brands = await db.brand.findMany({
      where: {
        OR: scopes.map(({ organizationId, categoryId }) => ({
          organizationId,
          categories: { some: { id: categoryId } },
        })),
      },
      select: {
        id: true,
        organizationId: true,
        categories: { select: { id: true } },
      },
    });
    return brands.flatMap((brand) =>
      brand.categories
        .filter((category) => scopeByCategoryId.get(category.id) === brand.organizationId)
        .map((category) => ({
          brandId: brand.id,
          organizationId: brand.organizationId,
          categoryId: category.id,
        })),
    );
  } catch (error) {
    if (!isMissingBrandCategoryTable(error)) throw error;
    const products = await db.product.findMany({
      where: {
        OR: scopes.map(({ organizationId, categoryId }) => ({
          organizationId,
          categoryId,
          brandId: { not: null },
        })),
      },
      distinct: ['brandId', 'categoryId'],
      select: { brandId: true, organizationId: true, categoryId: true },
    });
    return products.flatMap((product) =>
      product.brandId &&
      scopeByCategoryId.get(product.categoryId) === product.organizationId
        ? [{
            brandId: product.brandId,
            organizationId: product.organizationId,
            categoryId: product.categoryId,
          }]
        : [],
    );
  }
}

export function linkedCategories(
  shares: Awaited<ReturnType<typeof findCategorySharesForOrganization>>,
  organizationId: string,
) {
  return shares.map(({ sourceCategory, targetCategory }) =>
    sourceCategory.organizationId === organizationId
      ? { local: sourceCategory, remote: targetCategory }
      : { local: targetCategory, remote: sourceCategory },
  );
}

export function linkedCategoryWhere(organizationId: string): Prisma.CategoryWhereInput {
  return {
    OR: [
      { sourceCategoryShares: { some: { targetCategory: { organizationId } } } },
      { targetCategoryShare: { is: { sourceCategory: { organizationId } } } },
    ],
  };
}

export async function sharedPublicationMemberships(
  db: CatalogDb,
  userId: string | undefined,
  organizationIds: string[],
) {
  if (!userId || !organizationIds.length) return new Set<string>();
  const memberships = await db.orgMembership.findMany({
    where: { userId, organizationId: { in: [...new Set(organizationIds)] } },
    select: { organizationId: true },
  });
  return new Set(memberships.map(({ organizationId }) => organizationId));
}

export async function catalogSharingOrganizationIds(db: CatalogDb, organizationId: string) {
  const shares = await findCategorySharesForOrganization(db, organizationId);
  return new Set([
    organizationId,
    ...shares.flatMap((share) => [share.sourceCategory.organizationId, share.targetCategory.organizationId]),
  ]);
}

export async function sharedCategoryScope(
  db: CatalogDb,
  organizationId: string,
  categoryIds: string[],
) {
  const shares = await findCategorySharesForCategories(
    db,
    organizationId,
    categoryIds,
  );
  const linkedCategoryIds = new Set(categoryIds);
  const organizationIds = new Set([organizationId]);

  for (const share of shares) {
    linkedCategoryIds.add(share.sourceCategoryId);
    linkedCategoryIds.add(share.targetCategoryId);
    organizationIds.add(share.sourceCategory.organizationId);
    organizationIds.add(share.targetCategory.organizationId);
  }

  return {
    shares,
    categoryIds: [...linkedCategoryIds],
    organizationIds: [...organizationIds],
  };
}

export async function invalidateSharedCategoryCatalogs(
  prisma: PrismaService,
  cache: CatalogCacheService,
  organizationId: string,
  categoryIds: string[],
) {
  const scope = await sharedCategoryScope(prisma, organizationId, categoryIds);
  await Promise.all(
    scope.organizationIds.map((id) => cache.invalidateOrganization(id)),
  );
  return scope.organizationIds;
}

export async function invalidateOrganizationCatalogs(
  cache: CatalogCacheService,
  organizationIds: Iterable<string>,
) {
  await Promise.all(
    [...new Set(organizationIds)].map((id) => cache.invalidateOrganization(id)),
  );
}
