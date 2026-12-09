import { ImageResponse } from 'next/og';
import { blogReadMinutes, type JournalSection } from '@/features/blog/posts';
import {
  getBlogPublicContent,
  journalPost,
  journalSectionFields,
} from '@/features/blog/public-content';
import {
  loadOgFonts,
  loadOgLogoDataUri,
  resolveOgPhoto,
} from '@/lib/og/og-assets';
import { getOrRenderCachedOgPng } from '@/lib/og/og-cache';
import {
  decodeOgSlug,
  ogNotFoundResponse,
  ogUnavailableResponse,
} from '@/lib/og/og-response';
import {
  OG_IMAGE_SIZE,
  renderBlogOgTemplate,
} from '@/lib/og/og-templates';

type RouteContext = { params: Promise<{ slug: string }> };

const CACHE_HEADERS = {
  'Cache-Control': 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800',
};

const topicLabels: Record<string, string> = {
  tractor: 'Tractors & Field Guides',
  excavator: 'Hydraulic Excavators',
  'backhoe-loader': 'Backhoe Loaders',
  'wheel-loader': 'Wheel Loaders',
  harvestor: 'Combine Harvesters',
  'road-rollar-compactor': 'Road Rollers & Compactors',
  implement: 'Agricultural Implements',
  'rice-transplanter': 'Rice Transplanters',
  tiller: 'Power & Rotary Tillers',
};

export async function GET(request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const decodedSlug = decodeOgSlug(slug);
  if (!decodedSlug) return ogNotFoundResponse();

  const { searchParams } = new URL(request.url);
  const section = searchParams.get('section') ?? '';

  const content = await getBlogPublicContent().catch(() => null);
  if (!content) return ogUnavailableResponse();

  const rawPost =
    content.articles.find(
      (item) => item.slug === decodedSlug || item.previousSlugs?.includes(decodedSlug),
    ) ?? null;
  if (!rawPost) return ogNotFoundResponse();

  const sections = (['featured', 'latest', 'news'] as const).filter((name) =>
    content.settings?.[journalSectionFields[name]]?.includes(rawPost.id),
  );
  const selected =
    sections.find((name) => name === section) ??
    (!section && !content.settings?.blogArticleIds?.includes(rawPost.id)
      ? sections.find((name) => rawPost.editions?.[name])
      : undefined);
  const post = selected
    ? { ...rawPost, ...journalPost(rawPost, selected as JournalSection, 'detail') }
    : rawPost;

  return getOrRenderCachedOgPng(
    `blog:${rawPost.slug}:${selected ?? ''}`,
    async () => {
      const [fonts, logoDataUri] = await Promise.all([
        loadOgFonts(),
        loadOgLogoDataUri(),
      ]);

      const title = post.title;
      const summary =
        post.summary ||
        'Practical guides and industry insights on agricultural and construction machinery from Shiva Enterprise.';
      const primaryTopic = post.topics?.[0]?.trim().toLowerCase().replace(/\s+/g, '-') ?? '';
      const categoryLabel =
        post.eyebrow?.trim() ||
        topicLabels[primaryTopic] ||
        (post.kind === 'news' ? 'Machinery Industry News' : 'Machinery Journal');

      const photo = await resolveOgPhoto(
        post.image,
        [primaryTopic, post.topics?.join(' '), title].filter(Boolean).join(' '),
      );

      return new ImageResponse(
        renderBlogOgTemplate({
          title,
          summary,
          categoryLabel,
          readMinutes: blogReadMinutes(post),
          publisher: post.release?.publisher,
          photo,
          logoDataUri,
        }),
        { ...OG_IMAGE_SIZE, fonts },
      );
    },
    CACHE_HEADERS,
  );
}
