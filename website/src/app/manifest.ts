import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site.config';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: siteConfig.name,
    short_name: siteConfig.name,
    description: `${siteConfig.name} — ${siteConfig.tagline}, serving customers across ${siteConfig.offices.region}, ${siteConfig.offices.countryName}.`,
    start_url: '/',
    scope: '/',
    lang: siteConfig.defaultLocale,
    dir: 'ltr',
    display: 'standalone',
    background_color: siteConfig.branding.backgroundColor,
    theme_color: siteConfig.branding.themeColor,
    categories: [...siteConfig.branding.manifestCategories],
    icons: siteConfig.branding.manifestIcons.map((icon) => ({ ...icon })),
  };
}
