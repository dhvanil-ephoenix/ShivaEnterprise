import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  findCategorySharesForOrganization,
  findSharedBrandCategoryAssignments,
  linkedCategories
} from '../catalog/shared-category.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStats(organizationId: string) {
    const [categories, totalBrands, shares] = await Promise.all([
      this.prisma.category.findMany({
        where: { organizationId },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, name: true }
      }),
      this.prisma.brand.count({ where: { organizationId } }),
      findCategorySharesForOrganization(this.prisma, organizationId)
    ]);
    const links = linkedCategories(shares, organizationId);
    const categoryScopes = [
      ...categories.map(({ id }) => ({ organizationId, categoryId: id })),
      ...links.map(({ remote }) => ({
        organizationId: remote.organizationId,
        categoryId: remote.id
      }))
    ];
    const emptyScope: Prisma.ProductWhereInput = {
      id: { in: [] }
    };
    const productWhere: Prisma.ProductWhereInput = categoryScopes.length
      ? { OR: categoryScopes }
      : emptyScope;
    const [
      categoryCounts,
      productsMissingImages,
      recentProducts,
      productsAddedByMonth,
      sharedBrandAssignments
    ] = await Promise.all([
      categoryScopes.length
        ? this.prisma.product.groupBy({
            by: ['categoryId'],
            where: productWhere,
            _count: { _all: true }
          })
        : Promise.resolve([]),
      this.prisma.product.count({
        where: { ...productWhere, images: { none: {} } }
      }),
      this.prisma.product.findMany({
        where: productWhere,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          category: true,
          brand: true,
          series: true,
          images: true,
          organization: { select: { name: true } },
          specSections: { include: { fields: true } }
        }
      }),
      this.getProductsAddedByMonth(categoryScopes),
      findSharedBrandCategoryAssignments(this.prisma, links.map(({ remote }) => remote))
    ]);

    const countsByCategoryId = new Map(
      categoryCounts.map(({ categoryId, _count }) => [categoryId, _count._all])
    );
    const productsByCategory = categories.map((category) => {
      const sharedCount = links.reduce(
        (count, { local, remote }) =>
          count +
          (local.id === category.id
            ? (countsByCategoryId.get(remote.id) ?? 0)
            : 0),
        0
      );
      return {
        ...category,
        count: (countsByCategoryId.get(category.id) ?? 0) + sharedCount
      };
    });
    const linksByRemoteId = new Map(
      links.map((link) => [link.remote.id, link])
    );
    const recentProductsForOrganization = recentProducts.map((product) => {
      const link = linksByRemoteId.get(product.categoryId);
      if (!link) return product;
      return {
        ...product,
        categoryId: link.local.id,
        category: link.local,
        sharedFromOrganization: link.remote.organization.name,
        isHot: false
      };
    });

    return {
      totalProducts: categoryCounts.reduce((count, row) => count + row._count._all, 0),
      totalBrands: totalBrands + new Set(sharedBrandAssignments.map(({ brandId }) => brandId)).size,
      totalCategories: categories.length,
      totalSeries: 0,
      productsMissingImages,
      productsByCategory,
      productsAddedByMonth,
      recentProducts: recentProductsForOrganization
    };
  }

  private async getProductsAddedByMonth(
    categoryScopes: { organizationId: string; categoryId: string }[]
  ) {
    const months: { start: Date; end: Date; label: string }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      months.push({
        start,
        end,
        label: start.toLocaleString('en-US', { month: 'short' })
      });
    }

    const periods = Prisma.join(
      months.map(
        ({ start, end, label }) =>
          Prisma.sql`(${start}::timestamp, ${end}::timestamp, ${label}::text)`
      )
    );
    const categoryScope = categoryScopes.length
      ? Prisma.join(
          categoryScopes.map(
            ({ organizationId, categoryId }) =>
              Prisma.sql`(p."organizationId" = ${organizationId} AND p."categoryId" = ${categoryId})`
          ),
          ' OR '
        )
      : Prisma.sql`FALSE`;

    return this.prisma.$queryRaw<{ month: string; count: number }[]>`
      SELECT periods.label AS month, COUNT(p.id)::int AS count
      FROM (VALUES ${periods}) AS periods(start_at, end_at, label)
      LEFT JOIN "Product" p ON (${categoryScope})
        AND p."createdAt" >= periods.start_at AND p."createdAt" < periods.end_at
      GROUP BY periods.start_at, periods.label
      ORDER BY periods.start_at
    `;
  }
}
