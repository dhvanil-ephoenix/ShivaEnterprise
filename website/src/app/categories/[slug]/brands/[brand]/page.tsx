import { notFound, permanentRedirect } from 'next/navigation';
import { ProductCatalogUnavailable } from '@/features/catalog/components/product-detail-view';
import { getCatalogSnapshot } from '@/lib/data';
import {
  resolveCategoryBrandRedirect,
  type RedirectSearchParams,
} from '@/lib/server/catalog-redirects';

type PageProps = {
  params: Promise<{ slug: string; brand: string }>;
  searchParams: Promise<RedirectSearchParams>;
};

export default async function CategoryBrandRedirectPage({ params, searchParams }: PageProps) {
  const [{ slug, brand }, query, catalog] = await Promise.all([
    params,
    searchParams,
    getCatalogSnapshot(),
  ]);
  if (!catalog.available) return <ProductCatalogUnavailable />;
  const destination = resolveCategoryBrandRedirect(catalog, slug, brand, query);
  if (!destination) notFound();
  permanentRedirect(destination);
}
