import { getRequestOrigin } from '@/lib/server/request-origin';
import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata } from '@/config/seo';
import { BrandDirectoryView } from '@/features/brands/components/brand-directory-view';
import { buildBrandDirectoryItems } from '@/features/brands/lib/brand-directory';
import { CatalogPageSchema } from '@/features/catalog/components/catalog-page-schema';
import { brandPath } from '@/lib/catalog-navigation';
import { getCatalogSnapshot } from '@/lib/data';

export async function generateMetadata() {
  return buildPageMetadata(pageMetadata['/brands'], await getRequestOrigin());
}

export default async function BrandsPage() {
  const catalog = await getCatalogSnapshot();
  const brands = buildBrandDirectoryItems(catalog);

  return (
    <>
      <CatalogPageSchema
        name="Authorized Machinery Brands"
        path="/brands"
        breadcrumbs={[]}
        items={brands.map((brand) => ({
          name: brand.name,
          href: brandPath(brand.slug),
        }))}
      />
      <BrandDirectoryView brands={brands} />
    </>
  );
}
