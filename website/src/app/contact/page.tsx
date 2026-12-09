import { headers } from 'next/headers';
import { getRequestOrigin } from '@/lib/server/request-origin';
import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata, buildContactPageSchema } from '@/config/seo';
import { JsonLd } from '@/shared/components/common/json-ld';
import ContactPageView from '@/features/contact/components/contact-page-view';

export async function generateMetadata() {
  return buildPageMetadata(pageMetadata['/contact'], await getRequestOrigin());
}

export default async function ContactPage() {
  return (
    <>
      <JsonLd data={buildContactPageSchema(await getRequestOrigin(), (await headers()).get('x-site-language') === 'gu' ? '/gu/contact' : '/contact')} />
      <ContactPageView />
    </>
  );
}
