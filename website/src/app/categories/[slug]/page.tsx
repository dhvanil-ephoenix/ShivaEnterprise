import { notFound, permanentRedirect } from 'next/navigation';
import { ProductCatalogUnavailable } from '@/features/catalog/components/product-detail-view';
import { getCatalogSnapshot } from '@/lib/data';
import {
  resolveCategoryOrProductRedirect,
  type RedirectSearchParams,
} from '@/lib/server/catalog-redirects';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RedirectSearchParams>;
};

export default async function CategoryRedirectPage({ params, searchParams }: PageProps) {
  const [{ slug }, query, catalog] = await Promise.all([
    params,
    searchParams,
    getCatalogSnapshot(),
  ]);
  if (!catalog.available) return <ProductCatalogUnavailable />;
  const destination = resolveCategoryOrProductRedirect(catalog, slug, query);
  if (!destination) notFound();
  permanentRedirect(destination);
}
