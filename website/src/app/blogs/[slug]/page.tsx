import { notFound, permanentRedirect } from 'next/navigation';
import { blogPostPath } from '@/features/blog/posts';
import { getBlogPublicContent } from '@/features/blog/public-content';

export default async function PreviousArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await getBlogPublicContent();
  const posts = content.articles;
  const post = posts.find(item => item.slug === slug);
  if (!post) {
    const renamedPost = content.articles.find(item => item.previousSlugs?.includes(slug));
    if (renamedPost) permanentRedirect(blogPostPath(renamedPost));
  }
  if (!post) notFound();
  permanentRedirect(blogPostPath(post));
}
