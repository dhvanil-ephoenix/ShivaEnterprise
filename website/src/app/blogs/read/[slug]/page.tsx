import { notFound, permanentRedirect } from 'next/navigation';
import { buildPageMetadata } from '@/config/seo';
import { siteConfig } from '@/config/site.config';
import { BlogReadingPage, type RelatedBlogPost } from '@/features/blog/blog';
import { BlogArticleRefresh } from '@/features/blog/blog-article-refresh';
import { blogPostPath, type JournalSection } from '@/features/blog/posts';
import { getBlogPublicContent, getBlogRevision, journalPost, journalSectionFields, type BlogPublicContent, type ManagedBlogPost } from '@/features/blog/public-content';
import { getRequestOrigin } from '@/lib/server/request-origin';
import { JsonLd } from '@/shared/components/common/json-ld';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ section?: string | string[] }> };

type ArticlePageData = { post: ReturnType<typeof journalPost>; relatedPosts: RelatedBlogPost[] };

const topicShareImages = new Map([
  ['backhoe-loader', { url: '/images/blog/topics/backhoe-loader.jpg', alt: 'Backhoe loader' }],
  ['excavator', { url: '/images/blog/excavator-site.jpg', alt: 'Excavator on a construction site' }],
  ['tractor', { url: '/images/blog/tractor-field.jpg', alt: 'Tractor working across a cultivated field' }],
]);

function relatedArticles(content: BlogPublicContent, current: ManagedBlogPost, section?: JournalSection): RelatedBlogPost[] {
  const preferredIds = section ? content.settings?.[journalSectionFields[section]] : content.settings?.blogArticleIds;
  const byId = new Map(content.articles.map((article) => [article.id, article]));
  const preferred = (preferredIds ?? []).flatMap((id) => {
    const article = byId.get(id);
    return article && article.id !== current.id ? [article] : [];
  });
  const fallback = content.articles.filter((article) => article.id !== current.id);
  const collection = preferredIds ? preferred : fallback;
  return collection.slice(0, 3).map((article) => ({
    post: section ? journalPost(article, section, 'main') : article,
    ...(section && { section }),
  }));
}

async function getArticle({ params, searchParams }: Props): Promise<ArticlePageData> {
  const [{ slug }, { section }, content] = await Promise.all([params, searchParams, getBlogPublicContent()]);
  const posts = content.articles;
  const post = posts.find(item => item.slug === slug);
  if (!post) {
    const renamedPost = content.articles.find(item => item.previousSlugs?.includes(slug));
    if (renamedPost) permanentRedirect(blogPostPath(renamedPost));
  }
  if (!post) notFound();
  const sections = (['featured', 'latest', 'news'] as const).filter((name) => content.settings?.[journalSectionFields[name]]?.includes(post.id));
  const selected = sections.find((name) => name === section) ?? (
    !section && !content.settings?.blogArticleIds?.includes(post.id) ? sections.find((name) => post.editions?.[name]) : undefined
  );
  return { post: selected ? journalPost(post, selected, 'detail') : post, relatedPosts: relatedArticles(content, post, selected) };
}

export async function generateMetadata(props: Props) {
  const [{ post }, { section }] = await Promise.all([getArticle(props), props.searchParams]);
  const origin = await getRequestOrigin();
  const topicImage = post.topics
    .map(topic => topicShareImages.get(topic.trim().toLowerCase().replace(/\s+/g, '-')))
    .find(image => image !== undefined);
  const sectionParam = Array.isArray(section) ? section[0] : section;
  const ogQuery = sectionParam ? `?section=${encodeURIComponent(sectionParam)}` : '';
  const metadata = buildPageMetadata({
    title: (post.seoTitle || post.title) + ' | ' + siteConfig.name,
    description: post.seoDescription || post.summary,
    path: blogPostPath(post),
    imageUrl: `/og/blog/${encodeURIComponent(post.slug)}${ogQuery}`,
    imageAlt: post.image ? post.imageAlt : (topicImage?.alt || post.title),
  }, origin);
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, type: 'article' as const },
  };
}

export default async function BlogArticle(props: Props) {
  const [{ post, relatedPosts }, origin, revision] = await Promise.all([
    getArticle(props), getRequestOrigin(), getBlogRevision(),
  ]);
  return (
    <>
      <BlogArticleRefresh key={revision} revision={revision} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': post.release ? 'NewsArticle' : 'BlogPosting',
        ...(post.release?.url && { citation: post.release.url }),
        ...((post.publishedOn ?? post.release?.date) && { datePublished: post.publishedOn ?? post.release?.date }),
        headline: post.title,
        description: post.summary,
        ...(post.image && { image: post.image }),
        author: { '@type': 'Organization', name: siteConfig.name, url: origin },
        mainEntityOfPage: new URL(blogPostPath(post), origin).href,
        inLanguage: 'en',
      }} />
      <BlogReadingPage post={post} relatedPosts={relatedPosts} />
    </>
  );
}
