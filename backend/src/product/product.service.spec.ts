import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductService } from './product.service.js';

describe('ProductService', () => {
  let service: ProductService;
  let prisma: {
    product: {
      findMany: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
    };
    categoryShare: {
      findMany: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(async () => {
    prisma = {
      product: {
        findMany: vi.fn(async () => []),
        count: vi.fn(async () => 0),
      },
      categoryShare: {
        findMany: vi.fn(async () => []),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductService,
        { provide: PrismaService, useValue: prisma },
        { provide: CatalogCacheService, useValue: new CatalogCacheService() },
      ],
    }).compile();

    service = module.get<ProductService>(ProductService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('orders all products by category sortOrder first, then product sortOrder within each category', async () => {
    await service.findMany('org-1');
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ organizationId: 'org-1' }),
      orderBy: [
        { category: { sortOrder: 'asc' } },
        { category: { name: 'asc' } },
        { categoryId: 'asc' },
        { sortOrder: 'asc' },
        { title: 'asc' },
        { id: 'asc' },
      ],
    }));
  });

  it('includes every product in an incoming shared category, including drafts', async () => {
    prisma.categoryShare.findMany.mockResolvedValueOnce([{
      sourceCategoryId: 'source-category',
      targetCategoryId: 'target-category',
      sourceCategory: {
        id: 'source-category',
        organizationId: 'source-org',
        isPublished: false,
        organization: { id: 'source-org', name: 'Source organization' },
      },
      targetCategory: {
        id: 'target-category',
        organizationId: 'target-org',
        isPublished: true,
        organization: { id: 'target-org', name: 'Target organization' },
      },
    }]);

    await service.findMany('target-org', { includeShared: true });

    const query = prisma.product.findMany.mock.calls[0][0];
    expect(query.where.OR).toContainEqual({
      organizationId: 'source-org',
      categoryId: 'source-category',
    });
    expect(query.where.isPublished).toBeUndefined();
  });
});
