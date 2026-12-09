import { JsonLd } from '@/shared/components/common/json-ld';
import { buildBreadcrumbSchema } from '@/config/seo';
import { getRequestOrigin } from '@/lib/server/request-origin';

interface CatalogPageSchemaProps {
  name: string;
  path: string;
  breadcrumbs: { name: string; href: string; }[];
  items: { name: string; href: string; }[];
}

export async function CatalogPageSchema({
  name,
  path,
  breadcrumbs,
  items,
}: CatalogPageSchemaProps) {
  const origin = await getRequestOrigin();
  const trail = [
    { name: 'Home', path: '/' },
    ...breadcrumbs.map((item) => ({ name: item.name, path: item.href })),
    { name, path },
  ];
  const schema = [
    buildBreadcrumbSchema(trail, origin),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${origin}${path}#webpage`,
      isPartOf: { '@id': `${origin}/#website` },
      name,
      url: `${origin}${path}`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: items.length,
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.name,
          url: `${origin}${item.href}`,
        })),
      },
    },
  ];
  return (
    <JsonLd data={schema} />
  );
}
