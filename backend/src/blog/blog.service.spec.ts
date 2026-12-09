import { BlogService } from './blog.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

const updatedAt = new Date('2026-12-01T00:00:00.000Z');

function settings(overrides: Partial<Record<'blogArticleIds' | 'featuredArticleIds' | 'latestBlogArticleIds' | 'latestNewsArticleIds' | 'spotlightArticleId', string[] | string | null>> = {}) {
  return {
    organizationId: 'org-1',
    updatedAt,
    spotlightArticleId: null,
    blogArticleIds: [],
    featuredArticleIds: [],
    latestBlogArticleIds: [],
    latestNewsArticleIds: [],
    ...overrides,
  };
}

function serviceFor(currentSettings: ReturnType<typeof settings>) {
  const tx = {
    $queryRaw: vi.fn(),
    blog: {
      findUnique: vi.fn().mockResolvedValue(currentSettings),
      findUniqueOrThrow: vi.fn().mockResolvedValue(currentSettings),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      findFirst: vi.fn().mockResolvedValue({ editions: { news: { main: { title: 'News' } } } }),
      update: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prisma = {
    $transaction: vi.fn((callback) => callback(tx)),
    blog: { findUnique: vi.fn().mockResolvedValue({ id: 'settings' }) },
  };
  return { service: new BlogService(prisma as unknown as PrismaService), tx };
}

describe('BlogService.deleteBlogEntry', () => {
  it('removes only the selected placement and its section edition when the article is used elsewhere', async () => {
    const { service, tx } = serviceFor(settings({
      featuredArticleIds: ['shared-article'],
      latestNewsArticleIds: ['shared-article'],
    }));

    await expect(service.deleteBlogEntry('org-1', 'news', 'shared-article')).resolves.toBe(true);

    expect(tx.blog.updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', kind: 'PAGE_SETTINGS', slug: '', updatedAt },
      data: { latestNewsArticleIds: [] },
    });
    expect(tx.blog.deleteMany).not.toHaveBeenCalled();
    expect(tx.blog.update).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', id: 'shared-article', kind: 'ARTICLE' },
      data: { editions: {} },
    });
  });

  it('deletes the article and shifts the next item to the top when its selected placement is the last one', async () => {
    const { service, tx } = serviceFor(settings({ blogArticleIds: ['removed-card', 'next-card'] }));

    await expect(service.deleteBlogEntry('org-1', 'blog', 'removed-card')).resolves.toBe(true);

    expect(tx.blog.deleteMany).toHaveBeenCalledWith({
      where: { id: 'removed-card', organizationId: 'org-1', kind: 'ARTICLE' },
    });
    expect(tx.blog.updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', kind: 'PAGE_SETTINGS', slug: '', updatedAt },
      data: { blogArticleIds: ['next-card'] },
    });
    expect(tx.blog.findFirst).not.toHaveBeenCalled();
  });

  it('treats an already removed placement as a successful retry', async () => {
    const { service, tx } = serviceFor(settings());

    await expect(service.deleteBlogEntry('org-1', 'featured', 'missing')).resolves.toBe(true);

    expect(tx.blog.updateMany).not.toHaveBeenCalled();
    expect(tx.blog.deleteMany).not.toHaveBeenCalled();
  });
});

describe('BlogService.reorderBlogEntries', () => {
  it('stores the admin-selected order for a section', async () => {
    const { service, tx } = serviceFor(settings({ blogArticleIds: ['first', 'second', 'third'] }));

    await expect(service.reorderBlogEntries('org-1', 'blog', ['first', 'second', 'third'], ['second', 'first', 'third'])).resolves.toBe(true);

    expect(tx.blog.updateMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', kind: 'PAGE_SETTINGS', slug: '', updatedAt },
      data: { blogArticleIds: ['second', 'first', 'third'] },
    });
  });

  it('rejects a stale order instead of replacing another admin update', async () => {
    const { service, tx } = serviceFor(settings({ blogArticleIds: ['new-first', 'second'] }));

    await expect(service.reorderBlogEntries('org-1', 'blog', ['first', 'second'], ['second', 'first']))
      .rejects.toThrow('The section changed');

    expect(tx.blog.updateMany).not.toHaveBeenCalled();
  });
});

describe('BlogService.findPublicContent', () => {
  it('reads an uninitialized organization and selects due scheduled articles without seeding or writing', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      organization: { findUnique: vi.fn().mockResolvedValue({ id: 'org' }) },
      blog: { findUnique: vi.fn().mockResolvedValue(null), findMany },
    };
    const service = new BlogService(prisma as unknown as PrismaService);
    const result = await service.findPublicContent('shop');
    expect(result).toEqual({ settings: null, topics: [], articles: [], managedSlugs: [] });
    expect(findMany.mock.calls[0][0].where).toEqual({
      organizationId: 'org',
      kind: 'ARTICLE',
      OR: [
        { status: 'PUBLISHED', OR: [{ publishedAt: null }, { publishedAt: { lte: expect.any(Date) } }] },
        { status: 'SCHEDULED', publishedAt: { lte: expect.any(Date) } },
      ],
    });
  });
});
