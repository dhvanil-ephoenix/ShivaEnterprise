import { headers } from 'next/headers';
import { getRequestOrigin } from '@/lib/server/request-origin';
import { buildBreadcrumbSchema } from '@/config/seo';
import { siteConfig } from '@/config/site.config';
import AboutPageView from '@/features/about/components/about-page-view';
import { JsonLd } from '@/shared/components/common/json-ld';

export default async function AboutPage() {
  const origin = await getRequestOrigin();
  const prefix = (await headers()).get('x-site-language') === 'gu' ? '/gu' : '';
  const schema = [
    buildBreadcrumbSchema([
      { name: 'Home', path: prefix || '/' },
      { name: 'About Us', path: prefix + '/about' },
    ], origin),
    {
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      '@id': `${origin}${prefix}/about#webpage`,
      name: `About ${siteConfig.name}`,
      url: `${origin}${prefix}/about`,
      mainEntity: { '@id': `${origin}/#organization` },
    },
  ];

  return (
    <>
      <JsonLd data={schema} />
      <AboutPageView />
    </>
  );
}
