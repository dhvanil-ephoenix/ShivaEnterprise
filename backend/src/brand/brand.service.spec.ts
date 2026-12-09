import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { BrandService } from './brand.service.js';
import { vi } from 'vitest';

describe('BrandService', () => {
  let service: BrandService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BrandService,
        { provide: PrismaService, useValue: {} },
        { provide: CatalogCacheService, useValue: new CatalogCacheService() },
      ],
    }).compile();

    service = module.get<BrandService>(BrandService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('shows brands used by products in a shared category under the receiving category', async () => {
    const missingBrandCategoryJoin = Object.assign(
      new Error('The table _BrandCategories does not exist'),
      { code: 'P2021' },
    );
    const sharedCategory = {
      sourceCategoryId: 'source-category',
      targetCategoryId: 'target-category',
      sourceCategory: {
        id: 'source-category',
        organizationId: 'source-org',
        organization: { id: 'source-org', name: 'Source organization' },
      },
      targetCategory: {
        id: 'target-category',
        organizationId: 'target-org',
        name: 'Tractor',
        organization: { id: 'target-org', name: 'Target organization' },
      },
    };
    const sourceBrand = {
      id: 'source-brand',
      organizationId: 'source-org',
      name: 'Mahindra',
      slug: 'mahindra',
      logoKey: null,
    };
    const prisma = {
      categoryShare: { findMany: vi.fn(async () => [sharedCategory]) },
      brand: {
        findMany: vi.fn(async (query: {
          include?: unknown;
          where?: { organizationId?: string; OR?: { categories?: unknown }[] };
        }) => {
          if (query.include) throw missingBrandCategoryJoin;
          if (query.where?.OR?.some((scope) => scope.categories)) {
            throw missingBrandCategoryJoin;
          }
          return query.where?.organizationId === 'source-org' ? [sourceBrand] : [];
        }),
      },
      product: {
        findMany: vi.fn(async (query: { where?: { OR?: unknown[] } }) =>
          query.where?.OR
            ? [{ organizationId: 'source-org', categoryId: 'source-category', brandId: 'source-brand' }]
            : [],
        ),
      },
    };
    const sharedBrandService = new BrandService(
      prisma as never,
      new CatalogCacheService(),
    );

    const result = await sharedBrandService.findMany('target-org');

    expect(result).toEqual({
      items: [expect.objectContaining({
        id: 'source-brand',
        name: 'Mahindra',
        sharedFromOrganization: 'Source organization',
        categories: [{ id: 'target-category', name: 'Tractor' }],
      })],
      totalCount: 1,
    });
  });
});
