import type { MetadataRoute } from 'next';
import type { CatalogSnapshot } from '@/lib/catalog';
import { blogPostPath } from '@/features/blog/posts';
import type { BlogPost } from '@/features/blog/posts';

export function buildSitemap(catalog: CatalogSnapshot, origin: string, articles: readonly BlogPost[] = []): MetadataRoute.Sitemap {
  const publicPages: string[] = JSON.parse(process.env.SITEMAP_PUBLIC_PAGES!);
  const paths = new Set(publicPages);
  paths.add('/blogs');
  for (const article of articles) paths.add(blogPostPath(article));

  for (const product of catalog.products) {
    if (!product.slug) continue;
    const path = '/products/' + encodeURIComponent(product.slug);
    paths.add(path);
  }

  return [...paths].sort().map((path) => ({ url: origin + path }));
}
