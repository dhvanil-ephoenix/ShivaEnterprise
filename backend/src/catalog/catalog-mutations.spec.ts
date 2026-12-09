import { CategoryService } from '../category/category.service.js';
import { BrandService } from '../brand/brand.service.js';
import { SeriesService } from '../series/series.service.js';
import { ProductService } from '../product/product.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

function setup() {
  const delegate = () => ({
    findFirst: vi.fn(async () => ({ id: 'record', slug: 'record', name: 'Name', categoryId: 'cat' })),
    findMany: vi.fn(async () => [{ id: 'a' }, { id: 'b' }]),
    findUnique: vi.fn(async () => null),
    create: vi.fn(async () => ({ id: 'record' })),
    update: vi.fn(async () => ({ id: 'record' })),
    updateMany: vi.fn(async () => ({ count: 1 })),
    aggregate: vi.fn(async () => ({ _max: { sortOrder: null } })),
    delete: vi.fn(async () => ({ id: 'record' })),
    deleteMany: vi.fn(async () => ({ count: 1 })),
    count: vi.fn(async () => 0),
  });
  const delegates = { category: delegate(), brand: delegate(), series: delegate(),
    product: delegate(), media: delegate(), specSection: delegate(),
    sharedHotProduct: { ...delegate(), deleteMany: vi.fn(async () => ({ count: 0 })) },
    categoryShare: { ...delegate(), findMany: vi.fn(async (): Promise<{
      sourceCategory: { organizationId: string };
      targetCategory: { organizationId: string };
    }[]> => []) } };
  delegates.category.count.mockResolvedValue(1);
  const $queryRaw = vi.fn(async (): Promise<unknown[]> => []);
  const prisma = { ...delegates, $queryRaw, $transaction: vi.fn(async (work: unknown) =>
    typeof work === 'function' ? work({ ...delegates, $queryRaw }) : Promise.all(work as Promise<unknown>[])) };
  const cache = new CatalogCacheService();
  const invalidate = vi.spyOn(cache, 'invalidateOrganization');
  const db = prisma as unknown as PrismaService;
  return { prisma, cache, invalidate, services: {
    category: new CategoryService(db, cache), brand: new BrandService(db, cache),
    series: new SeriesService(db, cache), product: new ProductService(db, cache),
  } };
}

const input = { id: 'record', name: 'Name', title: 'Product', categoryId: 'cat', categoryIds: ['cat'], brandId: 'brand',
  isPublished: false, images: [], specSections: [] };

describe('admin changes invalidate the public catalog after commit', () => {
  it('moves adjacent categories in either direction while preserving manually assigned order numbers', async () => {
    const { prisma, services, invalidate } = setup();
    const first = { id: 'a', sortOrder: 2 };
    const second = { id: 'b', sortOrder: 7 };
    const third = { id: 'c', sortOrder: 12 };
    prisma.category.findMany.mockResolvedValueOnce([first, second, third]);
    expect(await services.category.moveCategory('org', 'a', 'b')).toBe(true);
    expect(prisma.category.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { organizationId: 'org' } }));
    expect(prisma.category.update.mock.calls).toEqual([
      [{ where: { id: 'b' }, data: { sortOrder: 2 } }],
      [{ where: { id: 'a' }, data: { sortOrder: 7 } }],
    ]);
    const swapped = [{ id: 'b', sortOrder: 2 }, { id: 'a', sortOrder: 7 }, third];
    prisma.category.findMany.mockImplementation(async () => [...swapped]);
    expect(await services.category.moveCategory('org', 'a', 'b')).toBe(false);
    expect(await services.category.moveCategory('org', 'b', 'c')).toBe(false);
    expect(await services.category.moveCategory('org', 'missing', 'a')).toBe(false);
    expect(prisma.category.update).toHaveBeenCalledTimes(2);
    expect(await services.category.moveCategory('org', 'b', 'a')).toBe(true);
    expect(prisma.category.update).toHaveBeenLastCalledWith({ where: { id: 'b' }, data: { sortOrder: 7 } });
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it('keeps a move visible when legacy categories share an order number', async () => {
    const { prisma, services } = setup();
    const categories = [{ id: 'a', sortOrder: 1 }, { id: 'b', sortOrder: 1 }];
    prisma.category.findMany.mockResolvedValueOnce(categories);
    expect(await services.category.moveCategory('org', 'a', 'b')).toBe(true);
    expect(prisma.category.update).toHaveBeenCalledExactlyOnceWith({ where: { id: 'a' }, data: { sortOrder: 2 } });
  });

  it('deletes the single reviewed category and its products', async () => {
    const { prisma, services, invalidate } = setup();
    const category = { id: 'record', name: 'Tractor' };
    const products = [{ id: 'model', title: 'Model', categoryId: category.id }];
    prisma.category.findFirst.mockResolvedValue(category as never);
    prisma.product.findMany.mockResolvedValue(products as never);
    const preview = await services.category.previewDeletion('org', category.id);
    expect(preview).toMatchObject({ category, products });
    expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { organizationId: 'org', categoryId: category.id },
    }));
    await services.category.delete('org', category.id, preview.token);
    expect(prisma.product.deleteMany).toHaveBeenCalledWith({
      where: { organizationId: 'org', id: { in: ['model'] } },
    });
    expect(prisma.category.delete).toHaveBeenCalledWith({ where: { id: category.id } });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith('org');
  });

  it('requires a fresh review when category contents change', async () => {
    const { prisma, services, invalidate } = setup();
    await expect(services.category.delete('org', 'record', 'old-token')).rejects.toThrow('Category contents changed');
    prisma.category.findFirst.mockResolvedValueOnce(null as never);
    await expect(services.category.previewDeletion('org', 'missing')).rejects.toThrow('Category not found');
    expect(prisma.product.deleteMany).not.toHaveBeenCalled();
    expect(prisma.category.delete).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('saves an available product order within its own category', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.product.findFirst.mockResolvedValueOnce({ categoryId: 'cat', sortOrder: 2 } as never);
    prisma.product.findFirst.mockResolvedValueOnce(null as never);
    await services.product.setOrder('org', 'record', 1);
    expect(prisma.product.findFirst).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: { organizationId: 'org', categoryId: 'cat', sortOrder: 1, id: { not: 'record' } },
    }));
    expect(prisma.product.update).toHaveBeenCalledWith({ where: { id: 'record' }, data: { sortOrder: 1 } });
    expect(invalidate).toHaveBeenCalledOnce();
  });
  it('changes product visibility without changing its saved order', async () => {
    const { prisma, services } = setup();
    await services.product.setPublication('org', 'record', false);
    await services.product.setPublication('org', 'record', true);
    expect(prisma.product.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: 'record', organizationId: 'org' }, data: { isPublished: false },
    });
    expect(prisma.product.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: 'record', organizationId: 'org' }, data: { isPublished: true },
    });
  });
  it('sets and clears a Hot Product for its owning organization and invalidates the public snapshot', async () => {
    const { prisma, services, invalidate } = setup();
    const eligibleProduct = { isPublished: true, images: [{ key: 'image-key', externalUrl: null }] };
    prisma.product.findFirst.mockResolvedValueOnce({ ...eligibleProduct, isHot: false } as never);
    prisma.product.findFirst.mockResolvedValueOnce({ ...eligibleProduct, isHot: true } as never);
    await expect(services.product.setHot('org', 'record', true)).resolves.toBe(true);
    await expect(services.product.setHot('org', 'record', false)).resolves.toBe(true);
    expect(prisma.product.update.mock.calls).toEqual([
      [{ where: { id: 'record', organizationId: 'org' }, data: { isHot: true } }],
      [{ where: { id: 'record', organizationId: 'org' }, data: { isHot: false } }],
    ]);
    expect(invalidate.mock.calls).toEqual([['org'], ['org']]);
    prisma.product.findFirst.mockResolvedValueOnce(null as never);
    prisma.product.findFirst.mockResolvedValueOnce(null as never);
    await expect(services.product.setHot('other-org', 'record', true)).rejects.toThrow('Product not found');
    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it('stores a shared product star in the receiving organization only', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.product.findFirst.mockResolvedValueOnce(null as never);
    prisma.product.findFirst.mockResolvedValueOnce({
      isPublished: true, isHot: true, images: [{ key: 'image-key', externalUrl: null }],
    } as never);

    await expect(services.product.setHot('shiva', 'abbizz-product', true)).resolves.toBe(true);
    expect(prisma.sharedHotProduct.create).toHaveBeenCalledExactlyOnceWith({
      data: { organizationId: 'shiva', productId: 'abbizz-product' },
    });
    expect(prisma.product.update).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledExactlyOnceWith('shiva');
  });

  it('blocks a fifth star and allows replacing a starred product within the organization', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.product.findFirst.mockResolvedValue({
      isHot: false, isPublished: true, images: [{ key: 'image-key', externalUrl: null }],
    } as never);
    prisma.product.count.mockResolvedValue(4);

    await expect(services.product.setHot('org', 'new', true)).rejects.toThrow('HOT_PRODUCT_LIMIT');
    expect(prisma.product.update).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();

    await expect(services.product.setHot('org', 'new', true, 'old')).resolves.toBe(true);
    expect(prisma.product.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: 'old', organizationId: 'org', isHot: true }, data: { isHot: false },
    });
    expect(prisma.product.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: 'new', organizationId: 'org' }, data: { isHot: true },
    });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith('org');
  });

  it('keeps the current stars when a replacement is stale or belongs to another organization', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.product.findFirst.mockResolvedValue({
      isHot: false, isPublished: true, images: [{ key: 'image-key', externalUrl: null }],
    } as never);
    prisma.product.count.mockResolvedValue(4);
    prisma.product.updateMany.mockResolvedValue({ count: 0 });

    await expect(services.product.setHot('org', 'new', true, 'old')).rejects.toThrow('HOT_PRODUCT_SELECTION_CHANGED');
    expect(prisma.product.update).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });
  it('rejects a product order already used in the same category, including drafts', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.product.findFirst.mockResolvedValueOnce({ categoryId: 'cat', sortOrder: 2 } as never);
    prisma.product.findFirst.mockResolvedValueOnce({ title: 'Existing model' } as never);
    await expect(services.product.setOrder('org', 'record', 1)).rejects.toThrow('ORDER_TAKEN:Existing model');
    expect(prisma.product.findFirst).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: { organizationId: 'org', categoryId: 'cat', sortOrder: 1, id: { not: 'record' } },
    }));
    expect(prisma.product.update).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });
  it('saves category order within the organization and invalidates the catalog', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.category.findFirst.mockResolvedValueOnce({ id: 'record', slug: 'record', sortOrder: 1 } as never);
    prisma.category.findFirst.mockResolvedValueOnce(null as never);
    await services.category.setOrder('org', 'record', 3);
    expect(prisma.category.update).toHaveBeenCalledWith({
      where: { id: 'record' },
      data: { sortOrder: 3 },
    });
    expect(invalidate).toHaveBeenCalledOnce();
    await expect(services.category.setOrder('org', 'record', -1)).rejects.toThrow();
    expect(prisma.category.update).toHaveBeenCalledTimes(1);
  });
  it('rejects a used order in the organization without changing the category', async () => {
    const { prisma, services, invalidate } = setup();
    prisma.category.findFirst.mockResolvedValueOnce({ sortOrder: 1 } as never);
    prisma.category.findFirst.mockResolvedValueOnce({ name: 'Kubota' } as never);
    await expect(services.category.setOrder('org', 'record', 2)).rejects.toThrow('ORDER_TAKEN:Kubota');
    expect(prisma.category.findFirst).toHaveBeenNthCalledWith(2, expect.objectContaining({
      where: { organizationId: 'org', sortOrder: 2, id: { not: 'record' } },
    }));
    expect(prisma.category.update).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });
  for (const entity of ['category', 'brand', 'series', 'product'] as const) {
    for (const action of ['create', 'update', 'delete'] as const) {
      it(`${entity} ${action} refreshes the organization's warm catalog`, async () => {
        const { services, cache, invalidate } = setup();
        const load = vi.fn(async () => ({ organizationId: 'org', snapshot: {
          available: true, categories: [], products: [], brands: [],
        } }));
        await cache.get('shiva-enterprise', load);
        if (action === 'delete') await services[entity].delete('org', input.id);
        else await services[entity][action]('org', input);
        expect(invalidate).toHaveBeenCalledExactlyOnceWith('org');
        await cache.get('shiva-enterprise', load);
        expect(load).toHaveBeenCalledTimes(2);
      });

      it(`failed ${entity} ${action} preserves the existing cache`, async () => {
        const { prisma, services, invalidate } = setup();
        prisma[entity][action].mockRejectedValueOnce(new Error('write failed'));
        const request = action === 'delete'
          ? services[entity].delete('org', input.id)
          : services[entity][action]('org', input);
        await expect(request).rejects.toThrow('write failed');
        expect(invalidate).not.toHaveBeenCalled();
      });
    }
  }

  it('refreshes every linked catalog when shared product brands or series change', async () => {
    const { services, invalidate, prisma } = setup();
    prisma.categoryShare.findMany.mockResolvedValue([
      { sourceCategory: { organizationId: 'org' }, targetCategory: { organizationId: 'first' } },
      { sourceCategory: { organizationId: 'org' }, targetCategory: { organizationId: 'second' } },
    ]);

    for (const service of [services.brand, services.series]) {
      invalidate.mockClear();
      await service.update('org', input);
      expect(invalidate.mock.calls).toEqual([['org'], ['first'], ['second']]);
    }
  });

  it('category reorder invalidates only after its transaction completes', async () => {
    const { prisma, services, invalidate } = setup();
    await services.category.reorder('org', { orderedIds: ['a', 'b'] });
    expect(invalidate).toHaveBeenCalledExactlyOnceWith('org');
    invalidate.mockClear();
    prisma.$transaction.mockRejectedValueOnce(new Error('rollback'));
    await expect(services.category.reorder('org', { orderedIds: ['a', 'b'] })).rejects.toThrow('rollback');
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('rejects duplicate category names', async () => {
    const { prisma, services } = setup();
    prisma.$queryRaw.mockResolvedValueOnce([]).mockResolvedValueOnce([{ name: 'Tractor' }]);
    await expect(services.category.create('org', { name: ' TRACTOR ' })).rejects.toThrow('"Tractor" already exists.');
    expect(prisma.category.create).not.toHaveBeenCalled();
  });

  it('requires owned categories on brand creation and preserves links used by products', async () => {
    const { prisma, services } = setup();
    await expect(services.brand.create('org', { ...input, categoryIds: [] })).rejects.toThrow('valid category');
    prisma.category.count.mockResolvedValueOnce(0);
    await expect(services.brand.create('org', input)).rejects.toThrow('valid category');
    expect(prisma.category.count).toHaveBeenCalledWith({ where: { organizationId: 'org', id: { in: ['cat'] } } });
    prisma.product.count.mockResolvedValueOnce(1);
    await expect(services.brand.update('org', input)).rejects.toThrow('before removing their category');
    expect(prisma.brand.update).not.toHaveBeenCalled();
  });

  it.each(['create', 'update'] as const)('rejects a mismatched category and brand on product %s', async action => {
    const { prisma, services } = setup();
    prisma.brand.findFirst.mockResolvedValueOnce(null as never);
    await expect(services.product[action]('org', input)).rejects.toThrow('brand assigned to this category');
    expect(prisma.brand.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: input.brandId, organizationId: 'org', categories: { some: { id: input.categoryId, organizationId: 'org' } } },
    }));
    expect(prisma.product[action]).not.toHaveBeenCalled();
  });

  it('a product save waits for commit, including image/spec and publication changes', async () => {
    const { prisma, services, invalidate } = setup();
    let commit!: () => void;
    prisma.$transaction.mockImplementationOnce(async (work) => {
      const result = await (work as (tx: typeof prisma) => Promise<unknown>)(prisma);
      return new Promise((resolve) => { commit = () => resolve(result); });
    });
    const save = services.product.update('org', input);
    await vi.waitFor(() => expect(commit).toBeTypeOf('function'));
    expect(prisma.product.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ isPublished: false, images: { create: [] }, specSections: { create: [] } }),
    }));
    expect(invalidate).not.toHaveBeenCalled();
    commit();
    await save;
    expect(invalidate).toHaveBeenCalledExactlyOnceWith('org');
  });

  it('records old product slugs in previousSlugs when a product rename changes its slug', async () => {
    const { prisma, services } = setup();
    prisma.product.findFirst.mockResolvedValueOnce({
      id: 'record',
      slug: 'old-model',
      previousSlugs: ['older-model'],
      title: 'Old Model',
      categoryId: 'cat',
      brandId: 'brand',
      seriesId: null,
    } as never);
    prisma.product.findFirst.mockResolvedValueOnce({
      categoryId: 'cat',
      brandId: 'brand',
      seriesId: null,
    } as never);

    await services.product.update('org', { ...input, title: 'New Model' });

    expect(prisma.product.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        slug: 'new-model',
        previousSlugs: ['older-model', 'old-model'],
      }),
    }));
  });
});
