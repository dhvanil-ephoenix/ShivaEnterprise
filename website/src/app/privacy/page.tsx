import { getRequestOrigin } from '@/lib/server/request-origin';
import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata } from '@/config/seo';
import { LegalPage } from '@/shared/components/common/legal-page';

export async function generateMetadata() {
  return buildPageMetadata(pageMetadata['/privacy'], await getRequestOrigin());
}

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
