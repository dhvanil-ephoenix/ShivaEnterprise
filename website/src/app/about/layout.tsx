import { getRequestOrigin } from '@/lib/server/request-origin';
import { pageMetadata } from '@/config/page-metadata';
import { buildPageMetadata } from '@/config/seo';

export async function generateMetadata() {
  return buildPageMetadata(pageMetadata['/about'], await getRequestOrigin());
}

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
