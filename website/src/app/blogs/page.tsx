import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata } from '@/config/seo';
import { BlogIndex } from '@/features/blog/journal';
import { getBlogIndexContent } from '@/features/blog/public-content';
import { getRequestOrigin } from '@/lib/server/request-origin';

export async function generateMetadata() {
  return buildPageMetadata(pageMetadata['/blogs'], await getRequestOrigin());
}

export default async function BlogsPage() {
  const blogContent = await getBlogIndexContent();
  return <BlogIndex content={blogContent} />;
}
