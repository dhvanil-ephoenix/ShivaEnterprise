import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BlogArticleStatus, BlogArticleType, type Blog, type Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { legacyBlogPosts } from './legacy-blog-data.js';
import { readBlogArticleContent, type BlogEdition, type BlogSubpage, type EditionFields, type EditionSection } from './blog-editions.js';
import { sanitizeBlogSubpage } from './blog-subpage.js';

export const sectionFields = {
  blog: 'blogArticleIds',
  featured: 'featuredArticleIds',
  latest: 'latestBlogArticleIds',
  news: 'latestNewsArticleIds',
} as const;

export type BlogSectionName = keyof typeof sectionFields;

const articleRow = { kind: 'ARTICLE' } as const;
const settingsRow = { kind: 'PAGE_SETTINGS', slug: '' } as const;
const settingsKey = (organizationId: string) => ({
  ...settingsRow, organizationId_slug: { organizationId, slug: settingsRow.slug },
});
const settingsScope = (organizationId: string) => ({ ...settingsRow, organizationId });

export function readBlogSections(value: Prisma.JsonValue) {
  return Array.isArray(value) ? value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const { id, title, body, sortOrder } = item;
    return typeof id === 'string' && typeof title === 'string' && typeof body === 'string' && typeof sortOrder === 'number'
      ? [{ id, title, body, sortOrder }] : [];
  }) : [];
}

function encodeSections(sections: { title: string; body: string }[]) {
  return sections.map(({ title, body }, sortOrder) => ({ id: randomUUID(), title, body, sortOrder }));
}

type StoredTopic = {
  id: string; slug: string; name: string; description: string; imageKey: string | null; sortOrder: number; isActive: boolean;
};

function readTopicCatalog(value: Prisma.JsonValue | undefined): StoredTopic[] {
  return Array.isArray(value) ? value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const { id, slug, name, description, imageKey, sortOrder, isActive } = item;
    return typeof id === 'string' && typeof slug === 'string' && typeof name === 'string' &&
      typeof description === 'string' && (typeof imageKey === 'string' || imageKey === null) &&
      typeof sortOrder === 'number' && typeof isActive === 'boolean'
      ? [{ id, slug, name, description, imageKey, sortOrder, isActive }] : [];
  }) : [];
}

export function blogSettingsFields(settings: Blog) {
  const { id, eyebrow, headline, intro, featuredButtonLabel, featuredTitle, featuredDescription,
    spotlightTitle, spotlightModel, spotlightArticleId, featuredArticleIds, blogArticleIds, latestBlogArticleIds,
    latestNewsArticleIds, newsQuestions, latestBlogsTitle, latestNewsTitle, latestNewsDescription, latestBlogCount,
    latestNewsCount, showTopicIndex, showSpotlight, showFeatured, showLatestBlogs, showLatestNews, updatedAt } = settings;
  return { id, eyebrow: eyebrow ?? 'Shiva Enterprise', headline, intro, featuredButtonLabel, featuredTitle, featuredDescription,
    spotlightTitle, spotlightModel, spotlightArticleId, featuredArticleIds, blogArticleIds, latestBlogArticleIds,
    latestNewsArticleIds, newsQuestions, latestBlogsTitle, latestNewsTitle, latestNewsDescription, latestBlogCount,
    latestNewsCount, showTopicIndex, showSpotlight, showFeatured, showLatestBlogs, showLatestNews, updatedAt };
}

// A scheduled article becomes visible at its saved time, including while every app instance is offline.
function publishedArticles(now = new Date()) {
  return {
    ...articleRow,
    OR: [
      { status: BlogArticleStatus.PUBLISHED, OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
      { status: BlogArticleStatus.SCHEDULED, publishedAt: { lte: now } },
    ],
  };
}

const defaultTopics = [
  ['tractor', 'Tractor', 'Daily workload, implements and turning space.'],
  ['implement', 'Implement', 'Hitch, PTO and hydraulic connections.'],
  ['harvestor', 'Harvester', 'Crop, header width and unloading clearance.'],
  ['rice-transplanter', 'Rice Transplanter', 'Seedling trays, row spacing and planting patterns.'],
  ['tiller', 'Tiller', 'Soil conditions, attachments and working width.'],
  ['excavator', 'Excavator', 'Digging depth, working radius and site access.'],
  ['backhoe-loader', 'Backhoe Loader', 'Front-loading and rear digging on the same job.'],
  ['wheel-loader', 'Wheel Loader', 'Bucket choice, stockpile travel and truck heights.'],
  ['road-rollar-compactor', 'Road Roller Compactor', 'Surface material, drum width and edge clearance.'],
] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanOptional(value?: string | null) {
  const cleaned = value?.trim();
  return cleaned ? cleaned : null;
}

export function isBlogImageKey(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^shiva-blog\/[\w-]+(?:\/[\w-]+)*$/.test(value);
}

function blogImageKey(value?: string | null) {
  const key = cleanOptional(value);
  if (key && !isBlogImageKey(key)) throw new BadRequestException('Upload the image to Cloudinary through the blog editor');
  return key;
}

@Injectable()
export class BlogService {
  constructor(private readonly prisma: PrismaService) {}

  async ensureDefaults(organizationId: string) {
    const settings = { where: settingsKey(organizationId), select: { id: true } };
    if (await this.prisma.blog.findUnique(settings)) return;

    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      // The articles, topics and settings requests can arrive together on first load.
      if (await tx.blog.findUnique(settings)) return;
      const topicCatalog = defaultTopics.map(([slug, name, description], sortOrder) => ({
        id: randomUUID(), slug, name, description, sortOrder, imageKey: null, isActive: true,
      }));
      const topicNames = new Map(topicCatalog.map(({ slug, name }) => [slug, name]));
      const existingArticleCount = await tx.blog.count({ where: { organizationId, ...articleRow } });
      if (existingArticleCount === 0) {
        for (const [sortOrder, legacy] of legacyBlogPosts.entries()) {
          await tx.blog.create({
            data: {
              organizationId,
              type: {
                category: BlogArticleType.CATEGORY,
                product: BlogArticleType.PRODUCT,
                brand: BlogArticleType.BRAND,
                news: BlogArticleType.NEWS,
              }[legacy.kind],
              status: BlogArticleStatus.PUBLISHED,
              title: legacy.title,
              slug: legacy.slug,
              sortOrder: sortOrder + 1,
              summary: legacy.summary,
              publishedAt: legacy.publishedOn
                ? new Date(`${legacy.publishedOn}T12:00:00.000Z`)
                : legacy.sourceDate ? new Date(`${legacy.sourceDate}T12:00:00.000Z`) : null,
              sourcePublisher: legacy.publisher,
              sourceUrl: legacy.sourceUrl,
              sourceDate: legacy.sourceDate ? new Date(`${legacy.sourceDate}T12:00:00.000Z`) : null,
              sections: encodeSections(legacy.sections),
              topics: legacy.topics.map((slug) => topicNames.get(slug) ?? slug),
            },
          });
        }
      }

      const featuredSlugs = [
        'choosing-a-tractor',
        'excavator-specifications',
        'loader-selection',
        'choosing-a-road-roller',
        'combine-harvester-selection',
      ];
      const featured = await tx.blog.findMany({
        where: { organizationId, ...articleRow, slug: { in: featuredSlugs } },
        select: { id: true, slug: true },
      });
      const featuredIdBySlug = new Map(featured.map((article) => [article.slug, article.id]));
      const featuredArticleIds = featuredSlugs.flatMap((slug) => {
        const id = featuredIdBySlug.get(slug);
        return id ? [id] : [];
      });

      const publicArticles = await tx.blog.findMany({
        where: { organizationId, ...publishedArticles() },
        select: { id: true, type: true, publishedAt: true, sourceDate: true },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      });
      const day = (value: Date | null) => value?.toISOString().slice(0, 10) ?? '';
      const guides = publicArticles.filter(article => article.type !== BlogArticleType.NEWS)
        .sort((a, b) => day(b.publishedAt).localeCompare(day(a.publishedAt)));
      const news = publicArticles.filter(article => article.type === BlogArticleType.NEWS)
        .sort((a, b) => day(b.sourceDate).localeCompare(day(a.sourceDate)));

      return tx.blog.create({
        data: {
          ...settingsScope(organizationId),
          eyebrow: 'Shiva Enterprise',
          topicCatalog,
          featuredArticleIds,
          blogArticleIds: guides.slice(0, 6).map(article => article.id),
          latestBlogArticleIds: guides.filter(article => article.publishedAt).slice(0, 4).map(article => article.id),
          latestNewsArticleIds: news.slice(0, 10).map(article => article.id),
        },
      });
    }, { timeout: 60_000 });
  }

  async findArticles(organizationId: string, filter: {
    search?: string;
    status?: BlogArticleStatus;
    type?: BlogArticleType;
  } = {}) {
    await this.ensureDefaults(organizationId);
    return this.prisma.blog.findMany({
      where: {
        organizationId,
        ...articleRow,
        AND: filter.status === BlogArticleStatus.PUBLISHED ? publishedArticles()
          : filter.status === BlogArticleStatus.SCHEDULED
            ? { status: filter.status, publishedAt: { gt: new Date() } }
            : { status: filter.status },
        type: filter.type,
        OR: filter.search
          ? [
              { title: { contains: filter.search, mode: 'insensitive' } },
              { summary: { contains: filter.search, mode: 'insensitive' } },
              { slug: { contains: filter.search, mode: 'insensitive' } },
            ]
          : undefined,
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    });
  }

  findArticle(organizationId: string, id: string) {
    return this.prisma.blog.findFirst({
      where: { id, organizationId, ...articleRow },
    });
  }

  async findTopics(organizationId: string) {
    const row = await this.prisma.blog.findUnique({ where: settingsKey(organizationId), select: { topicCatalog: true } });
    return readTopicCatalog(row?.topicCatalog).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }

  async findSettings(organizationId: string) {
    await this.ensureDefaults(organizationId);
    return blogSettingsFields(await this.prisma.blog.findUniqueOrThrow({ where: settingsKey(organizationId) }));
  }

  private async uniqueSlug(organizationId: string, rawSlug: string, excludeId?: string, db: Pick<PrismaService, 'blog'> = this.prisma) {
    const base = slugify(rawSlug) || 'article';
    let slug = base;
    let suffix = 2;
    while (true) {
      const match = await db.blog.findUnique({
        where: { organizationId_slug: { organizationId, slug } },
        select: { id: true },
      });
      if (!match || match.id === excludeId) return slug;
      slug = `${base}-${suffix++}`;
    }
  }

  async findBlogCards(organizationId: string, section: BlogSectionName = 'blog') {
    await this.ensureDefaults(organizationId);
    const settings = await this.prisma.blog.findUniqueOrThrow({ where: settingsKey(organizationId) });
    const ids = settings[sectionFields[section]];
    const resolvedTopics = readTopicCatalog(settings.topicCatalog);
    const articles = await this.prisma.blog.findMany({
      where: {
        organizationId, id: { in: ids }, type: section === 'news' ? BlogArticleType.NEWS : { not: BlogArticleType.NEWS }, ...publishedArticles(),
      },
    });
    const byId = new Map(articles.map((article) => [article.id, article]));
    return ids.flatMap((id) => {
      const article = byId.get(id);
      return article ? [{ ...article, resolvedTopics }] : [];
    });
  }

  async deleteBlogEntry(organizationId: string, section: BlogSectionName, id: string) {
    const field = sectionFields[section];
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const settings = await tx.blog.findUnique({ where: settingsKey(organizationId) });
      if (!settings || !settings[field].includes(id)) return true;

      const saved = await tx.blog.updateMany({
        where: { ...settingsScope(organizationId), updatedAt: settings.updatedAt },
        data: { [field]: settings[field].filter((entryId) => entryId !== id) },
      });
      if (!saved.count) throw new ConflictException('The section changed. Try deleting the entry again.');

      const shared = settings.spotlightArticleId === id ||
        Object.values(sectionFields).some((other) => other !== field && settings[other].includes(id));
      if (!shared) {
        await tx.blog.deleteMany({ where: { id, organizationId, ...articleRow } });
      } else if (section !== 'blog') {
        const article = await tx.blog.findFirst({ where: { id, organizationId, ...articleRow }, select: { editions: true } });
        const editions = { ...readBlogArticleContent(article?.editions) };
        if (editions[section]) {
          delete editions[section];
          await tx.blog.update({ where: { organizationId, id, ...articleRow }, data: { editions } });
        }
      }
      return true;
    });
  }

  async reorderBlogEntries(organizationId: string, section: BlogSectionName, expectedIds: string[], ids: string[]) {
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Each article can appear only once');
    await this.ensureDefaults(organizationId);
    const field = sectionFields[section];
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const settings = await tx.blog.findUniqueOrThrow({ where: settingsKey(organizationId) });
      const currentIds = settings[field];
      const expectedMatches = currentIds.length === expectedIds.length &&
        currentIds.every((id, index) => id === expectedIds[index]);
      if (!expectedMatches) throw new ConflictException('The section changed. Reload the current items and try again.');

      const isSameSet = currentIds.length === ids.length &&
        currentIds.every((id) => ids.includes(id));
      if (!isSameSet) throw new BadRequestException('Keep every article in the section when changing its order');

      const saved = await tx.blog.updateMany({
        where: { ...settingsScope(organizationId), updatedAt: settings.updatedAt },
        data: { [field]: ids },
      });
      if (!saved.count) throw new ConflictException('The section changed. Reload the current items and try again.');
      return true;
    });
  }

  async saveBlogEdition(organizationId: string, section: EditionSection, input: BlogEdition & { id?: string }) {
    const cleanFields = (fields: EditionFields) => {
      const title = fields.title.trim();
      if (!title) throw new BadRequestException('Enter a title');
      return {
        title, summary: fields.summary.trim(), coverImageKey: blogImageKey(fields.coverImageKey),
        date: fields.date ?? null, readingMinutes: fields.readingMinutes ?? null, eyebrow: cleanOptional(fields.eyebrow),
      };
    };
    const main = cleanFields(input.main);
    const detail = cleanFields(input.detail);
    const category = section === 'featured' ? cleanOptional(input.category) : null;
    const publisher = section === 'news' ? cleanOptional(input.publisher) : null;
    const sourceUrl = section === 'news' ? cleanOptional(input.sourceUrl) : null;
    if (!detail.summary || (section !== 'featured' && !main.summary)) throw new BadRequestException('Enter the description');
    if (section === 'featured' && !category) throw new BadRequestException('Enter a topic');
    if (section === 'news' && (!main.date || !publisher)) throw new BadRequestException('Enter the release date and publisher');
    if (section === 'latest' && !main.date && main.readingMinutes == null) throw new BadRequestException('Choose a card date or reading time');
    if (sourceUrl && (!URL.canParse(sourceUrl) || !/^https?:\/\//i.test(sourceUrl))) {
      throw new BadRequestException('Enter a valid HTTP or HTTPS source link');
    }
    const sections = input.sections.map(({ title, body }) => ({ title: title.trim(), body: body.trim() }));
    if (sections.some(({ title, body }) => !title || !body)) throw new BadRequestException('Complete each On this page entry');
    const edition = { main, detail, category, publisher, sourceUrl, sections };
    const field = sectionFields[section];
    const type = section === 'news' ? BlogArticleType.NEWS : BlogArticleType.CATEGORY;
    await this.ensureDefaults(organizationId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      if (input.id) {
        const settings = await tx.blog.findUniqueOrThrow({ where: settingsKey(organizationId),
          select: { featuredArticleIds: true, latestBlogArticleIds: true, latestNewsArticleIds: true },
        });
        const article = settings[field].includes(input.id) && await tx.blog.findFirst({
          where: { id: input.id, organizationId, ...publishedArticles(), type: section === 'news' ? type : { not: BlogArticleType.NEWS } },
          select: { id: true, editions: true },
        });
        if (!article) throw new NotFoundException('Article is not in this section');
        const content = readBlogArticleContent(article.editions);
        const previous = content[section]?.subpage;
        const document = input.subpage ? sanitizeBlogSubpage(input.subpage, process.env.CLOUDINARY_CLOUD_NAME, previous) : previous;
        await tx.blog.update({
          where: { id: article.id },
          data: { editions: { ...content, [section]: { ...edition, ...(document && { subpage: document }) } } },
        });
        return article.id;
      }
      const subpage = input.subpage && sanitizeBlogSubpage(input.subpage, process.env.CLOUDINARY_CLOUD_NAME);
      const slug = await this.uniqueSlug(organizationId, detail.title, undefined, tx);
      const { _max } = await tx.blog.aggregate({ where: { organizationId, ...articleRow }, _max: { sortOrder: true } });
      const article = await tx.blog.create({ data: {
        organizationId, slug, type, title: detail.title, summary: detail.summary, eyebrow: detail.eyebrow,
        coverImageKey: detail.coverImageKey, coverImageAlt: detail.coverImageKey ? detail.title : '',
        displayDate: detail.date ? new Date(`${detail.date}T00:00:00Z`) : null, readingMinutes: detail.readingMinutes,
        sourceDate: section === 'news' && main.date ? new Date(`${main.date}T00:00:00Z`) : null,
        sourcePublisher: publisher, sourceUrl, status: BlogArticleStatus.PUBLISHED, publishedAt: new Date(),
        sortOrder: (_max.sortOrder ?? 0) + 1, editions: { [section]: { ...edition, ...(subpage && { subpage }) } },
        sections: encodeSections(sections), topics: category ? [category] : [],
      } });
      await tx.blog.update({ where: settingsKey(organizationId), data: { [field]: { push: article.id } } });
      return article.id;
    });
  }

  async saveBlogCard(organizationId: string, input: {
    id?: string;
    eyebrow?: string | null;
    title: string;
    summary: string;
    coverImageKey?: string | null;
    date?: string | null;
    readingMinutes?: number | null;
    topic?: string | null;
    sections: { title: string; body: string }[];
    subpage?: BlogSubpage | null;
  }) {
    const title = input.title.trim();
    const summary = input.summary.trim();
    const coverImageKey = blogImageKey(input.coverImageKey);
    const displayDate = input.date == null ? input.date : new Date(`${input.date}T00:00:00.000Z`);
    const sections = encodeSections(input.sections.map(({ title, body }) => ({ title: title.trim(), body: body.trim() })));
    const topic = cleanOptional(input.topic);
    if (!title || !summary) throw new BadRequestException('Title and description are required');
    if (displayDate && (Number.isNaN(displayDate.valueOf()) || displayDate.toISOString().slice(0, 10) !== input.date)) {
      throw new BadRequestException('Enter a valid date');
    }
    const readingMinutes = input.readingMinutes;
    if (readingMinutes != null && (!Number.isInteger(readingMinutes) || readingMinutes < 1 || readingMinutes > 2_147_483_647)) {
      throw new BadRequestException('Enter a valid whole number of minutes');
    }
    if (!displayDate && readingMinutes == null) throw new BadRequestException('Choose a date or enter a reading time');
    if (sections.some((section) => !section.title || !section.body)) {
      throw new BadRequestException('Each On this page entry needs a title and description');
    }

    await this.ensureDefaults(organizationId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const data = { title, summary, coverImageKey, displayDate, readingMinutes, eyebrow: cleanOptional(input.eyebrow), sections,
        topics: input.topic === undefined ? undefined : topic ? [topic] : [],
      };
      if (input.id) {
        const settings = await tx.blog.findUniqueOrThrow({ where: settingsKey(organizationId), select: { blogArticleIds: true } });
        const existing = settings.blogArticleIds.includes(input.id) && await tx.blog.findFirst({
          where: { id: input.id, organizationId, type: { not: BlogArticleType.NEWS }, ...publishedArticles() },
          select: { id: true, coverImageKey: true, coverImageAlt: true, editions: true },
        });
        if (!existing) throw new NotFoundException('Blog card not found');
        const content = readBlogArticleContent(existing.editions);
        const subpage = input.subpage && sanitizeBlogSubpage(input.subpage, process.env.CLOUDINARY_CLOUD_NAME, content.blogSubpage);
        return tx.blog.update({
          where: { id: existing.id },
          data: {
            ...data,
            coverImageAlt: coverImageKey ? (existing.coverImageKey === coverImageKey && existing.coverImageAlt) || title : '',
            imagePosition: existing.coverImageKey === coverImageKey ? undefined : 'center',
            ...(subpage && { editions: { ...content, blogSubpage: subpage } }),
          },
        });
      }

      const subpage = input.subpage && sanitizeBlogSubpage(input.subpage, process.env.CLOUDINARY_CLOUD_NAME);
      const slug = await this.uniqueSlug(organizationId, title, undefined, tx);
      const { _max } = await tx.blog.aggregate({ where: { organizationId, ...articleRow }, _max: { sortOrder: true } });
      const article = await tx.blog.create({
        data: {
          ...data, organizationId, slug, sortOrder: (_max.sortOrder ?? 0) + 1,
          status: BlogArticleStatus.PUBLISHED, publishedAt: new Date(),
          coverImageAlt: coverImageKey ? title : '',
          ...(subpage && { editions: { blogSubpage: subpage } }),
        },
      });
      await tx.blog.update({ where: settingsKey(organizationId), data: { blogArticleIds: { push: article.id } } });
      return article;
    });
  }

  async saveArticle(organizationId: string, input: {
    placement?: BlogSectionName;
    id?: string;
    type: BlogArticleType;
    status: BlogArticleStatus;
    title: string;
    slug?: string;
    summary: string;
    coverImageKey?: string | null;
    coverImageAlt?: string;
    imagePosition?: string;
    publishedAt?: Date | null;
    sourcePublisher?: string | null;
    sourceUrl?: string | null;
    sourceDate?: Date | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
    topicSlugs: string[];
    sections: { title: string; body: string }[];
  }) {
    const title = input.title.trim();
    const summary = input.summary.trim();
    const sections = input.sections
      .map((section) => ({ title: section.title.trim(), body: section.body.trim() }))
      .filter((section) => section.title || section.body);

    if (!title || !summary) throw new BadRequestException('Title and summary are required');
    const coverImageKey = blogImageKey(input.coverImageKey);
    if (coverImageKey && input.status !== BlogArticleStatus.DRAFT && !input.coverImageAlt?.trim()) {
      throw new BadRequestException('Add alt text for the cover image');
    }
    if (sections.length === 0 || sections.some((section) => !section.title || !section.body)) {
      throw new BadRequestException('Add at least one complete content section');
    }
    if (input.type === BlogArticleType.NEWS) {
      if (!input.sourcePublisher?.trim() || !input.sourceUrl?.trim() || !input.sourceDate) {
        throw new BadRequestException('News articles need a publisher, source URL and release date');
      }
      try {
        const source = new URL(input.sourceUrl);
        if (source.protocol !== 'https:' && source.protocol !== 'http:') throw new Error();
      } catch {
        throw new BadRequestException('Enter a valid http or https source URL');
      }
    }

    const existing = input.id
      ? await this.prisma.blog.findFirst({ where: { id: input.id, organizationId, ...articleRow } })
      : null;
    if (input.id && !existing) throw new NotFoundException('Blog article not found');
    if (existing && existing.type !== input.type) {
      const settings = await this.prisma.blog.findUnique({
        where: settingsKey(organizationId),
        select: {
          blogArticleIds: true,
          featuredArticleIds: true,
          latestBlogArticleIds: true,
          latestNewsArticleIds: true,
        },
      });
      const guidesSelected = [
        ...(settings?.blogArticleIds ?? []),
        ...(settings?.featuredArticleIds ?? []),
        ...(settings?.latestBlogArticleIds ?? []),
      ];
      const newsSelected = settings?.latestNewsArticleIds ?? [];
      if ((input.type === BlogArticleType.NEWS && guidesSelected.includes(existing.id)) ||
        (input.type !== BlogArticleType.NEWS && newsSelected.includes(existing.id))) {
        throw new BadRequestException('Remove this article from its current section before changing its article type');
      }
    }

    const topics = [...new Set(input.topicSlugs.map((topic) => topic.trim()).filter(Boolean))];
    if (topics.some((topic) => topic.length > 100)) throw new BadRequestException('Topic names can be at most 100 characters');

    const slug = await this.uniqueSlug(organizationId, input.slug?.trim() || title, input.id);
    const sortOrder = existing?.sortOrder ?? ((await this.prisma.blog.aggregate({
      where: { organizationId, ...articleRow },
      _max: { sortOrder: true },
    }))._max.sortOrder ?? 0) + 1;
    const requestedDate = input.publishedAt ?? existing?.publishedAt ?? null;
    const publishedAt = input.status === BlogArticleStatus.PUBLISHED
      ? requestedDate && requestedDate.getTime() <= Date.now() ? requestedDate : new Date()
      : input.status === BlogArticleStatus.SCHEDULED ? requestedDate : null;
    if (input.status === BlogArticleStatus.SCHEDULED && (!publishedAt || publishedAt.getTime() <= Date.now())) {
      throw new BadRequestException('Choose a future publish date for a scheduled article');
    }

    const data = {
      type: input.type,
      status: input.status,
      title,
      slug,
      sortOrder,
      previousSlugs: existing
        ? [...new Set([...existing.previousSlugs, ...(existing.slug !== slug ? [existing.slug] : [])])]
        : [],
      summary,
      coverImageKey,
      coverImageAlt: coverImageKey ? input.coverImageAlt?.trim() ?? '' : '',
      imagePosition: input.imagePosition?.trim() || 'center',
      publishedAt,
      sourcePublisher: input.type === BlogArticleType.NEWS ? cleanOptional(input.sourcePublisher) : null,
      sourceUrl: input.type === BlogArticleType.NEWS ? cleanOptional(input.sourceUrl) : null,
      sourceDate: input.type === BlogArticleType.NEWS ? input.sourceDate ?? null : null,
      seoTitle: cleanOptional(input.seoTitle),
      seoDescription: cleanOptional(input.seoDescription),
      sections: encodeSections(sections),
      topics,
    };

    if (!input.id) {
      const placement = input.placement;
      if (placement && ((placement === 'news') !== (input.type === BlogArticleType.NEWS))) {
        throw new BadRequestException('Choose an article type that fits this section');
      }
      if (placement) await this.ensureDefaults(organizationId);
      return this.prisma.$transaction(async tx => {
        const article = await tx.blog.create({
          data: {
            ...data, organizationId,
          },
        });
        if (placement) {
          await tx.blog.update({
            where: settingsKey(organizationId),
            data: { [sectionFields[placement]]: { push: article.id } },
          });
        }
        return article;
      });
    }

    return this.prisma.blog.update({ where: { id: input.id, organizationId, ...articleRow }, data });
  }

  async archiveArticle(organizationId: string, id: string) {
    const result = await this.prisma.blog.updateMany({
      where: { id, organizationId, ...articleRow },
      data: { status: BlogArticleStatus.ARCHIVED, publishedAt: null },
    });
    if (!result.count) throw new NotFoundException('Blog article not found');
    return true;
  }

  async saveTopic(organizationId: string, input: {
    id?: string;
    name: string;
    slug?: string;
    description: string;
    imageKey?: string | null;
    isActive?: boolean;
    sortOrder?: number;
  }) {
    const name = input.name.trim();
    const description = input.description.trim();
    const slug = slugify(input.slug?.trim() || name);
    const imageKey = blogImageKey(input.imageKey);
    if (!name || !description || !slug) throw new BadRequestException('Enter a topic name and description');
    return this.updateTopicCatalog(organizationId, (topics) => {
      const existing = topics.find((topic) => topic.id === input.id);
      if (input.id && !existing) throw new NotFoundException('Blog topic not found');
      if (topics.some((topic) => topic.slug === slug && topic !== existing)) {
        throw new ConflictException('A topic already uses this slug');
      }
      const topic = { id: existing?.id ?? randomUUID(), name, slug, description, imageKey,
        isActive: input.isActive ?? true, sortOrder: input.sortOrder ?? existing?.sortOrder ?? topics.length };
      if (existing) topics[topics.indexOf(existing)] = topic;
      else topics.push(topic);
      return topic;
    });
  }

  async setTopicActive(organizationId: string, id: string, active: boolean) {
    return this.updateTopicCatalog(organizationId, (topics) => {
      const topic = topics.find((item) => item.id === id);
      if (!topic) throw new NotFoundException('Blog topic not found');
      topic.isActive = active;
      return true;
    });
  }

  private async updateTopicCatalog<Result>(organizationId: string, update: (topics: StoredTopic[]) => Result) {
    await this.ensureDefaults(organizationId);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organizationId}, 0))::text`;
      const settings = await tx.blog.findUniqueOrThrow({ where: settingsKey(organizationId), select: { topicCatalog: true } });
      const topics = readTopicCatalog(settings.topicCatalog);
      const result = update(topics);
      await tx.blog.update({ where: settingsKey(organizationId), data: { topicCatalog: topics } });
      return result;
    });
  }

  async savePageSettings(organizationId: string, input: Partial<{
    expectedUpdatedAt: Date;
    blogArticleIds: string[];
    latestBlogArticleIds: string[];
    latestNewsArticleIds: string[];
    newsQuestions: { id: string; question: string; answer: string }[];
    eyebrow: string;
    headline: string;
    intro: string;
    featuredButtonLabel: string;
    featuredTitle: string;
    featuredDescription: string;
    spotlightTitle: string;
    spotlightModel: string;
    spotlightArticleId?: string | null;
    featuredArticleIds: string[];
    latestBlogsTitle: string;
    latestNewsTitle: string;
    latestNewsDescription: string;
    latestBlogCount: number;
    latestNewsCount: number;
    showTopicIndex: boolean;
    showSpotlight: boolean;
    showFeatured: boolean;
    showLatestBlogs: boolean;
    showLatestNews: boolean;
  }>) {
    if (!input.expectedUpdatedAt) {
      throw new BadRequestException('Reload the current section before saving changes');
    }
    for (const [section, field] of Object.entries(sectionFields)) {
      const ids = input[field];
      if (!ids?.length) continue;
      const count = await this.prisma.blog.count({
        where: { organizationId, ...articleRow, id: { in: ids }, type: section === 'news' ? BlogArticleType.NEWS : { not: BlogArticleType.NEWS } },
      });
      if (count !== ids.length) throw new BadRequestException('Choose distinct articles belonging to this section');
    }
    if (input.spotlightArticleId && !await this.prisma.blog.findFirst({
      where: { id: input.spotlightArticleId, organizationId, ...publishedArticles() }, select: { id: true },
    })) throw new BadRequestException('Choose a published spotlight article');
    const newsQuestions = input.newsQuestions?.map(({ id, question, answer }) => ({
      id, question: question.trim(), answer: answer.trim(),
    }));
    if (newsQuestions && (newsQuestions.some(q => !q.question || !q.answer) ||
      new Set(newsQuestions.map(q => q.id)).size !== newsQuestions.length)) {
      throw new BadRequestException('Each question needs a unique ID, a question and an answer');
    }
    const stringFields = [
      input.eyebrow,
      input.headline,
      input.intro,
      input.featuredButtonLabel,
      input.featuredTitle,
      input.featuredDescription,
      input.spotlightTitle,
      input.latestBlogsTitle,
      input.latestNewsTitle,
      input.latestNewsDescription,
    ];
    if (stringFields.some((value) => value !== undefined && !value.trim())) throw new BadRequestException('Page headings and descriptions cannot be blank');
    if ((input.latestBlogCount !== undefined && (input.latestBlogCount < 1 || input.latestBlogCount > 12)) ||
        (input.latestNewsCount !== undefined && (input.latestNewsCount < 1 || input.latestNewsCount > 20))) {
      throw new BadRequestException('Latest content counts are outside the supported range');
    }

    await this.ensureDefaults(organizationId);
    const saved = await this.prisma.blog.updateMany({
      where: { ...settingsScope(organizationId), updatedAt: input.expectedUpdatedAt },
      data: {
        eyebrow: input.eyebrow?.trim(),
        headline: input.headline?.trim(),
        intro: input.intro?.trim(),
        featuredButtonLabel: input.featuredButtonLabel?.trim(),
        featuredTitle: input.featuredTitle?.trim(),
        featuredDescription: input.featuredDescription?.trim(),
        spotlightTitle: input.spotlightTitle?.trim(),
        spotlightModel: input.spotlightModel?.trim(),
        spotlightArticleId: input.spotlightArticleId,
        featuredArticleIds: input.featuredArticleIds,
        blogArticleIds: input.blogArticleIds,
        latestBlogArticleIds: input.latestBlogArticleIds,
        latestNewsArticleIds: input.latestNewsArticleIds,
        newsQuestions,
        latestBlogsTitle: input.latestBlogsTitle?.trim(),
        latestNewsTitle: input.latestNewsTitle?.trim(),
        latestNewsDescription: input.latestNewsDescription?.trim(),
        latestBlogCount: input.latestBlogCount,
        latestNewsCount: input.latestNewsCount,
        showTopicIndex: input.showTopicIndex,
        showSpotlight: input.showSpotlight,
        showFeatured: input.showFeatured,
        showLatestBlogs: input.showLatestBlogs,
        showLatestNews: input.showLatestNews,
      },
    });
    if (!saved.count) throw new ConflictException('This section changed. Reload the current items and try again.');
    return blogSettingsFields(await this.prisma.blog.findUniqueOrThrow({ where: settingsKey(organizationId) }));
  }

  async findPublicContent(organizationSlug: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { slug: organizationSlug },
      select: { id: true },
    });
    if (!organization) return { settings: null, topics: [], articles: [], managedSlugs: [] };

    const now = new Date();
    const [pageRow, articles, managedSlugs] = await Promise.all([
      this.prisma.blog.findUnique({ where: settingsKey(organization.id) }),
      this.prisma.blog.findMany({
        where: {
          organizationId: organization.id,
          ...publishedArticles(now),
        },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.blog.findMany({
        where: { organizationId: organization.id, ...articleRow },
        select: { slug: true, previousSlugs: true },
      }),
    ]);

    return {
      settings: pageRow ? blogSettingsFields(pageRow) : null,
      topics: readTopicCatalog(pageRow?.topicCatalog).filter((topic) => topic.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
      articles,
      managedSlugs: managedSlugs.flatMap((article) => [article.slug, ...article.previousSlugs]),
    };
  }
}
