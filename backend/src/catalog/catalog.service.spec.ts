import { CatalogService } from './catalog.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { StorageService } from '../storage/storage.service.js';

describe('public catalog database reads', () => {
  function setup() {
    const category = { id: 'cat', name: 'Tractors', slug: 'tractors', description: 'Heavy-duty farming tractors.' as string | null, sortOrder: 0, imageKey: null as string | null };
    const brand = { id: 'brand', name: 'Brand', slug: 'brand', logoKey: 'logo' };
    const product = {
      id: 'p', title: 'Tractor', slug: 'tractor', organizationId: 'org', categoryId: 'cat', category, brand, isHot: true,
      series: { id: 'series', name: 'Model' }, horsepower: '50', variant: '4WD',
      colours: ['Green'], specPdfKey: 'brochure', descriptionIntro: 'Saved description',
      images: [{ id: 'image', key: 'photo', externalUrl: null, sortOrder: 0 }],
      specSections: [{ name: 'Engine', fields: [{ key: 'Power', value: '50' }] }],
    };
    const prisma = {
      organization: { findUnique: vi.fn(async () => ({ id: 'org' })) },
      category: { findMany: vi.fn(async () => [category]) },
      categoryShare: { findMany: vi.fn(async () => []) },
      product: { findMany: vi.fn(async () => [product]) },
      brand: { findMany: vi.fn(async () => [brand]) },
    };
    const cache = new CatalogCacheService();
    const service = new CatalogService(prisma as unknown as PrismaService,
      { getServingUrl: (key: string) => `https://media.test/${key}` } as StorageService, cache);
    return { service, cache, prisma, product, category };
  }

  it('50 public requests query each delegate once and retain images/specs/models/counts', async () => {
    const { service, prisma } = setup();
    const results = await Promise.all(Array.from({ length: 50 }, () => service.getCatalog('test-org')));
    for (const delegate of Object.values(prisma)) {
      expect(Object.values(delegate)[0]).toHaveBeenCalledTimes(1);
    }
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        organizationId: { in: ['org'] }, categoryId: { in: ['cat'] }, isPublished: true,
        OR: [{ brandId: null }, { brand: { isPublished: true } }],
      },
    }));
    expect(results[0].products[0]).toMatchObject({
      title: 'Tractor', isHot: true, images: [{ url: 'https://media.test/photo' }],
      series: { name: 'Model' }, specPdfUrl: 'https://media.test/brochure',
      specSections: [{ name: 'Engine', fields: [{ key: 'Power', value: '50' }] }],
    });
    expect(results[0].categories[0]).toMatchObject({
      productCount: 1,
      imageUrl: null,
      description: 'Heavy-duty farming tractors.',
    });
  });

  it('an invalidation refreshes product, category image and counts together', async () => {
    const { service, prisma, cache } = setup();
    await service.getCatalog('test-org');
    prisma.product.findMany.mockResolvedValue([]);
    await cache.invalidateOrganization('org');
    const next = await service.getCatalog('test-org');
    expect(next.products).toEqual([]);
    expect(next.categories[0]).toMatchObject({ productCount: 0, imageUrl: null });
    expect(prisma.product.findMany).toHaveBeenCalledTimes(2);
  });

  it('publishes only a saved category image and removes it without falling back to a product image', async () => {
    const { service, cache, category } = setup();
    category.imageKey = 'shiva-categories/cover';
    category.description = '  Updated admin copy  ';
    expect((await service.getCatalog('test-org')).categories[0]).toMatchObject({
      imageUrl: 'https://media.test/shiva-categories/cover',
      description: 'Updated admin copy',
    });
    category.imageKey = null;
    category.description = '   ';
    await cache.invalidateOrganization('org');
    const next = await service.getCatalog('test-org');
    expect(next.categories[0].imageUrl).toBeNull();
    expect(next.categories[0].description).toBeNull();
    expect(next.products[0].images[0].url).toBe('https://media.test/photo');
  });

  it('hides products assigned to a draft category', async () => {
    const { service, prisma } = setup();
    prisma.category.findMany.mockResolvedValue([]);
    prisma.product.findMany.mockResolvedValue([]);
    const result = await service.getCatalog('test-org');
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ organizationId: { in: ['org'] }, categoryId: { in: [] }, isPublished: true }),
    }));
    expect(result.categories).toEqual([]);
    expect(result.products).toEqual([]);
  });

  it('keeps saved positions when a category is drafted and published again', async () => {
    const { service, prisma, cache } = setup();
    const first = { id: 'a', name: 'A', slug: 'a', description: null, sortOrder: 0, imageKey: null };
    const second = { id: 'b', name: 'B', slug: 'b', description: null, sortOrder: 1, imageKey: null };
    const third = { id: 'c', name: 'C', slug: 'c', description: null, sortOrder: 2, imageKey: null };
    prisma.product.findMany.mockResolvedValue([]);
    prisma.category.findMany.mockResolvedValue([first, second, third]);
    expect((await service.getCatalog('test-org')).categories.map(row => row.id)).toEqual(['a', 'b', 'c']);
    prisma.category.findMany.mockResolvedValue([first, third]);
    await cache.invalidateOrganization('org');
    expect((await service.getCatalog('test-org')).categories.map(row => row.id)).toEqual(['a', 'c']);
    prisma.category.findMany.mockResolvedValue([first, second, third]);
    await cache.invalidateOrganization('org');
    expect((await service.getCatalog('test-org')).categories.map(row => row.id)).toEqual(['a', 'b', 'c']);
    expect(second.sortOrder).toBe(1);
  });

  it('a failed database load returns unavailable and recovers on the next request', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockRejectedValueOnce(new Error('offline'));
    expect(await service.getCatalog('test-org')).toEqual({ available: false, products: [], categories: [], brands: [] });
    expect((await service.getCatalog('test-org')).available).toBe(true);
  });

  it('exposes previousSlugs without conflicting with active product slugs', async () => {
    const { service, prisma, product, category } = setup();
    const renamed = {
      ...product,
      id: 'p2',
      title: 'New Tractor',
      slug: 'new-tractor',
      previousSlugs: ['tractor', 'legacy-tractor', 'new-tractor'],
      category,
    };
    prisma.product.findMany.mockResolvedValue([product, renamed] as never);
    const catalog = await service.getCatalog('test-org');
    expect(catalog.products.find((item) => item.id === 'p2')?.previousSlugs).toEqual(['legacy-tractor']);
  });
});
