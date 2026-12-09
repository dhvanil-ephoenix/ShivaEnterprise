import { PrismaService } from '../prisma/prisma.service.js';
import { DashboardService } from './dashboard.service.js';
import { vi } from 'vitest';

describe('DashboardService', () => {
  it('includes shared category products, brands, and recent items in organization stats', async () => {
    const sourceOrganization = {
      id: 'source-org',
      name: 'Source organization',
      slug: 'source-organization'
    };
    const targetOrganization = {
      id: 'target-org',
      name: 'Target organization',
      slug: 'target-organization'
    };
    const share = {
      sourceCategoryId: 'source-category',
      targetCategoryId: 'target-category',
      sourceCategory: {
        id: 'source-category',
        organizationId: sourceOrganization.id,
        organization: sourceOrganization
      },
      targetCategory: {
        id: 'target-category',
        organizationId: targetOrganization.id,
        name: 'Tractor',
        isPublished: true,
        organization: targetOrganization
      }
    };
    const recentProduct = {
      id: 'shared-product',
      title: 'Tractor model',
      categoryId: 'source-category',
      organizationId: sourceOrganization.id,
      category: share.sourceCategory,
      brand: { id: 'shared-brand', name: 'Mahindra' },
      series: null,
      images: [],
      specSections: [],
      organization: sourceOrganization,
      createdAt: new Date('2026-12-01T00:00:00.000Z'),
      isHot: true
    };
    const prisma = {
      category: {
        findMany: vi.fn(async () => [{ id: 'target-category', name: 'Tractor' }])
      },
      brand: {
        count: vi.fn(async () => 2),
        findMany: vi.fn(async () => [
          {
            id: 'shared-brand',
            organizationId: sourceOrganization.id,
            categories: [{ id: 'source-category' }]
          }
        ])
      },
      categoryShare: { findMany: vi.fn(async () => [share]) },
      product: {
        groupBy: vi.fn(async () => [
          { categoryId: 'target-category', _count: { _all: 2 } },
          { categoryId: 'source-category', _count: { _all: 3 } }
        ]),
        count: vi.fn(async () => 1),
        findMany: vi.fn(async () => [recentProduct])
      },
      $queryRaw: vi.fn(async () => [])
    };
    const service = new DashboardService(prisma as never as PrismaService);

    const stats = await service.getStats('target-org');

    expect(stats.totalProducts).toBe(5);
    expect(stats.totalBrands).toBe(3);
    expect(stats.productsByCategory).toEqual([
      { id: 'target-category', name: 'Tractor', count: 5 }
    ]);
    expect(stats.recentProducts[0]).toEqual(
      expect.objectContaining({
        id: 'shared-product',
        categoryId: 'target-category',
        category: share.targetCategory,
        sharedFromOrganization: 'Source organization',
        isHot: false
      })
    );
  });
});
