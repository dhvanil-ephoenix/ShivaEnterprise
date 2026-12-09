import { gujaratiPages, gujaratiPath } from '@/config/localized-pages';
import { buildPageMetadata } from '@/config/seo';
import { getRequestOrigin } from '@/lib/server/request-origin';

export async function generateMetadata() {
  const path = '/contact';
  return buildPageMetadata({ ...gujaratiPages[path], path: gujaratiPath(path) }, await getRequestOrigin());
}

export { default } from '../../contact/page';
