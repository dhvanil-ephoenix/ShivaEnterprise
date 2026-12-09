import { ImageResponse } from 'next/og';
import {
  loadOgFonts,
  loadOgLogoDataUri,
  loadPublicPhotoDataUri,
} from '@/lib/og/og-assets';
import { decodeOgSlug, ogNotFoundResponse } from '@/lib/og/og-response';
import {
  OG_IMAGE_SIZE,
  renderPageOgTemplate,
  STATIC_OG_PAGE_KEYS,
  type StaticOgPageKey,
} from '@/lib/og/og-templates';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return STATIC_OG_PAGE_KEYS.map((slug) => ({ slug }));
}

const VALID_KEYS = new Set<string>(STATIC_OG_PAGE_KEYS);

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  const { slug } = await params;
  const decodedSlug = decodeOgSlug(slug);
  if (!decodedSlug || !VALID_KEYS.has(decodedSlug)) return ogNotFoundResponse();

  const [fonts, logoDataUri, tractor, excavator, harvester, loader, roadFleet, tractorField, riceField, roadRoller] =
    await Promise.all([
      loadOgFonts(),
      loadOgLogoDataUri(),
      loadPublicPhotoDataUri('images/blog/topics/tractor.jpg'),
      loadPublicPhotoDataUri('images/blog/excavator-site.jpg'),
      loadPublicPhotoDataUri('images/blog/wheat-harvest.jpg'),
      loadPublicPhotoDataUri('images/blog/topics/wheel-loader.jpg'),
      loadPublicPhotoDataUri('images/blog/road-fleet.jpg'),
      loadPublicPhotoDataUri('images/blog/tractor-field.jpg'),
      loadPublicPhotoDataUri('images/blog/rice-field.jpg'),
      loadPublicPhotoDataUri('images/blog/road-roller.jpg'),
    ]);

  return new ImageResponse(
    renderPageOgTemplate(decodedSlug as StaticOgPageKey, logoDataUri, {
      tractor,
      excavator,
      harvester,
      loader,
      roadFleet,
      tractorField,
      riceField,
      roadRoller,
    }),
    {
      ...OG_IMAGE_SIZE,
      fonts,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000',
      },
    },
  );
}
