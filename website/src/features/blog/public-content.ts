import 'server-only';
import { createHash } from 'node:crypto';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { backendApiUrl, cloudinaryCloudName, organizationSlug } from '@/config/server';
import { CLOUDINARY_HOST } from '@/config/media';
import { blogReadMinutes, type BlogCardPost, type BlogPost, type JournalSection } from './posts';

type JournalFields = Pick<BlogPost, 'title' | 'summary' | 'image' | 'eyebrow' | 'readingMinutes'> & { date: string | null };
type JournalEdition = {
  main: JournalFields;
  detail: JournalFields;
  category: string | null;
  publisher: string | null;
  sourceUrl: string | null;
  sections: BlogPost['sections'];
  subpage?: BlogPost['subpage'];
};
export type ManagedBlogPost = BlogPost & { id: string; previousSlugs?: string[]; editions?: Partial<Record<JournalSection, JournalEdition>> };

export const journalSectionFields = {
  featured: 'featuredArticleIds', latest: 'latestBlogArticleIds', news: 'latestNewsArticleIds',
} as const;

export type BlogPageSettings = {
  newsQuestions: { id: string; question: string; answer: string }[];
  blogArticleIds: string[];
  latestBlogArticleIds: string[];
  latestNewsArticleIds: string[];
  eyebrow: string;
  headline: string;
  intro: string;
  featuredTitle: string;
  featuredDescription: string;
  featuredArticleIds: string[];
  latestBlogsTitle: string;
  latestNewsTitle: string;
  latestNewsDescription: string;
  latestBlogCount: number;
  latestNewsCount: number;
  showTopicIndex: boolean;
  showFeatured: boolean;
  showLatestBlogs: boolean;
  showLatestNews: boolean;
};

export type ManagedBlogTopic = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
};

export type BlogPublicContent = {
  settings: BlogPageSettings | null;
  topics: ManagedBlogTopic[];
  articles: ManagedBlogPost[];
};

export type BlogIndexContent = Pick<BlogPublicContent, 'settings'> & {
  topics: Pick<ManagedBlogTopic, 'slug' | 'name'>[];
  articles: BlogCardPost[];
  journalCards: Record<'featured' | 'news', BlogCardPost[]>;
};

function cloudinaryBlogImage(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.origin === `https://${CLOUDINARY_HOST}` && !url.username && !url.password
      && url.pathname.split('/')[1] === cloudinaryCloudName
      && /^\/[^/]+\/image\/upload\/(?:[a-z]+_[\w.,:-]+\/)*(?:v\d+\/)?shiva-blog\/[\w/-]+(?:\.[\w]+)?$/.test(url.pathname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function toBlogCardPost(post: BlogPost): BlogCardPost {
  const { id, slug, kind, topics, title, summary, eyebrow, image, imageAlt, imagePosition, publishedOn, readingMinutes, release } = post;
  return { id, slug, kind, topics, title, summary, eyebrow, image, imageAlt, imagePosition, publishedOn, readingMinutes, release, readMinutes: blogReadMinutes(post) };
}

export function journalPost(post: ManagedBlogPost, section: JournalSection, view: 'main' | 'detail'): BlogPost {
  const edition = post.editions?.[section];
  if (!edition) return post;
  const { title, summary, image, eyebrow, date, readingMinutes } = edition[view];
  const imageUrl = cloudinaryBlogImage(view === 'detail' ? edition.main.image : image);
  const release = section === 'news' && edition.main.date && edition.publisher
    ? { date: edition.main.date, publisher: edition.publisher, url: edition.sourceUrl ?? '' }
    : undefined;
  return {
    ...post, title, summary, eyebrow, image: imageUrl, imageAlt: imageUrl ? title : '',
    imagePosition: imageUrl === post.image ? post.imagePosition : undefined,
    publishedOn: readingMinutes == null ? date ?? undefined : undefined, readingMinutes, release,
    ...(view === 'detail' && { articleDate: readingMinutes == null ? date : null }),
    topics: edition.category ? [edition.category, ...post.topics.filter((topic) => topic !== edition.category)] : post.topics,
    sections: edition.sections,
    ...(view === 'detail' && { subpage: edition.subpage }),
  };
}

export const BLOG_PUBLIC_CONTENT_CACHE_TAG = 'public-blog';

async function loadBlogPublicContent(): Promise<BlogPublicContent> {
  const response = await fetch(`${backendApiUrl}/api/blog?org=${encodeURIComponent(organizationSlug)}`, {
    cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('Could not load published blog content');
  const { settings, topics, articles }: BlogPublicContent = await response.json();
  return {
    settings,
    topics: topics.map((topic) => ({ ...topic, imageUrl: cloudinaryBlogImage(topic.imageUrl) })),
    articles: articles.map((article) => ({ ...article, image: cloudinaryBlogImage(article.image) })),
  };
}

const getCachedBlogPublicContent = unstable_cache(
  loadBlogPublicContent,
  [BLOG_PUBLIC_CONTENT_CACHE_TAG, backendApiUrl, organizationSlug],
  { tags: [BLOG_PUBLIC_CONTENT_CACHE_TAG], revalidate: 30 },
);

export const getBlogPublicContent = cache(async (): Promise<BlogPublicContent> =>
  getCachedBlogPublicContent());

export async function getBlogRevision(): Promise<string> {
  const content = await getBlogPublicContent();
  return createHash('sha256').update(JSON.stringify(content)).digest('hex');
}

export async function getBlogIndexContent(): Promise<BlogIndexContent> {
  const { settings, topics, articles } = await getBlogPublicContent();
  const byId = new Map(articles.map((article) => [article.id, article]));
  const cards = (ids: string[] | undefined, section?: keyof BlogIndexContent['journalCards']) => (ids ?? []).flatMap((id) => {
    const post = byId.get(id);
    if (!post || (post.kind === 'news') !== (section === 'news')) return [];
    return [toBlogCardPost(section ? journalPost(post, section, 'main') : post)];
  });
  return {
    settings,
    topics: topics.map(({ slug, name }) => ({ slug, name })),
    articles: cards(settings?.showTopicIndex ? settings.blogArticleIds : undefined),
    journalCards: {
      featured: cards(settings?.showFeatured ? settings.featuredArticleIds : undefined, 'featured'),
      news: cards(settings?.showLatestNews ? settings.latestNewsArticleIds : undefined, 'news'),
    },
  };
}
