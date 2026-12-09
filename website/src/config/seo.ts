import type { Metadata, Viewport } from 'next';
import { gujaratiPages, gujaratiPath } from './localized-pages';
import { siteConfig } from './site.config';

const defaultSocialImage = {
  url: '/images/blog/tractor-field.jpg',
  width: 1440,
  height: 810,
  alt: 'Tractor working across a cultivated field',
} as const;

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  imageUrl?: string | null;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  ogTitle?: string;
  ogDescription?: string;
};

function resolveSocialImage(
  candidate: string | null | undefined,
  alt: string | undefined,
  origin: string,
  width?: number,
  height?: number,
) {
  if (candidate?.trim()) {
    try {
      const url = new URL(candidate, origin);
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        const isGeneratedOg = url.pathname.startsWith('/og/');
        const resolvedWidth = width ?? (isGeneratedOg ? 1200 : undefined);
        const resolvedHeight = height ?? (isGeneratedOg ? 630 : undefined);
        return {
          url: url.href,
          alt,
          ...(resolvedWidth && resolvedHeight ? { width: resolvedWidth, height: resolvedHeight } : {}),
        };
      }
    } catch {
      // An invalid image URL uses the shared preview.
    }
  }
  return { ...defaultSocialImage, url: new URL(defaultSocialImage.url, origin).href };
}

/** Builds consistent route metadata from the shared site configuration. */
export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
  imageUrl,
  imageAlt,
  imageWidth,
  imageHeight,
  ogTitle,
  ogDescription,
}: PageMetadataOptions, origin = siteConfig.siteUrl): Metadata {
  const basePath = path.replace(/^\/gu(?:\/|$)/, '/');
  const languages = Object.hasOwn(gujaratiPages, basePath)
    ? { en: origin + basePath, gu: origin + gujaratiPath(basePath), 'x-default': origin + basePath }
    : undefined;
  const pageUrl = new URL(path, `${origin}/`).toString();
  const image = resolveSocialImage(imageUrl, imageAlt, origin, imageWidth, imageHeight);
  const searchTitle = title.length > 60 ? title.replace(` | ${siteConfig.name}`, '').trim() || title : title;
  const normalized = description.replace(/\s+/g, ' ').trim();
  const excerpt = normalized.slice(0, 157).replace(/\s+\S*$/, '').trimEnd();
  const searchDescription = normalized.length <= 160 ? normalized : excerpt.replace(/[,;:–—-]+$/, '') + '…';
  const resolvedOgTitle = ogTitle ?? searchTitle;
  const resolvedOgDesc = ogDescription ?? searchDescription;

  return {
    title: searchTitle,
    description: searchDescription,
    alternates: { canonical: pageUrl, languages },
    openGraph: {
      title: resolvedOgTitle,
      description: resolvedOgDesc,
      url: pageUrl,
      siteName: siteConfig.name,
      locale: path.startsWith('/gu') ? 'gu_IN' : 'en_IN',
      type: 'website',
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedOgTitle,
      description: resolvedOgDesc,
      images: [image.url],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

/** Builds a Schema.org BreadcrumbList node with canonical site URLs. */
export function buildBreadcrumbSchema(items: readonly BreadcrumbEntry[], origin = siteConfig.siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.path === '/' ? origin : `${origin}${item.path}`,
    })),
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: siteConfig.branding.themeColor,
};

export function buildRootMetadata(origin: string): Metadata {
  return {
    metadataBase: new URL(origin),
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
    },
    title: `Farm & Construction Machinery | ${siteConfig.name}`,
    description:
      'Supplier of agricultural tractors, commercial excavators, backhoe loaders, and combine harvesters across Gujarat.',
    keywords: [
      'tractors',
      'kubota tractor',
      'rotary tiller',
      'farm machinery',
      'agricultural implements',
      'backhoe loader',
      'excavator',
      'shiva enterprise gujarat',
    ],
    authors: [{ name: siteConfig.name }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    openGraph: {
      title: `${siteConfig.name} | Heavy Machinery & Agricultural Equipment Dealer`,
      description:
        'Explore tractors, loaders, excavators, and agricultural implements from top brands available for inquiry across Gujarat.',
      url: origin,
      siteName: siteConfig.name,
      locale: 'en_IN',
      type: 'website',
      images: [
        {
          url: '/og/page/home',
          width: 1200,
          height: 630,
          alt: `${siteConfig.name} — 15+ Years Experience in Construction & Agricultural Machinery`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${siteConfig.name} | Machinery & Agricultural Equipment`,
      description:
        'Supplier of agricultural tractors, excavators, and farm machinery in Gujarat.',
      images: ['/og/page/home'],
    },
    manifest: siteConfig.branding.manifestPath,
  };
}
export function buildOrganizationSchema(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': ['WholesaleStore', 'AutoDealer'],
    '@id': `${origin}/#organization`,
    name: siteConfig.name,
    alternateName: ['\u0AB6\u0ABF\u0AB5\u0ABE \u0A8F\u0AA8\u0acd\u0A9f\u0AB0\u0aaa\u0acd\u0ab0\u0abe\u0a87\u0a9d', `${siteConfig.name} Gujarat`, `${siteConfig.name} Tractors & Machinery`],
    url: origin,
    logo: `${origin}${siteConfig.logoUrl}`,
    image: `${origin}${siteConfig.logoUrl}`,
    description:
      'Supplier of agricultural tractors, excavators, loaders, and farm machinery based in Gujarat, India.',
    telephone: siteConfig.contact.primaryPhoneRaw,
    email: siteConfig.contact.email,
    priceRange: '₹₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteConfig.offices.corporate.streetAddress,
      addressLocality: siteConfig.offices.corporate.city,
      addressRegion: siteConfig.offices.region,
      postalCode: siteConfig.offices.corporate.postalCode,
      addressCountry: siteConfig.offices.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: siteConfig.offices.corporate.latitude,
      longitude: siteConfig.offices.corporate.longitude,
    },
    areaServed: [
      { '@type': 'AdministrativeArea', name: 'Gujarat' },
      { '@type': 'Country', name: 'India' },
    ],
    department: [
      {
        '@type': 'LocalBusiness',
        name: `${siteConfig.name} - Head Office ${siteConfig.offices.head.city}`,
        address: {
          '@type': 'PostalAddress',
          streetAddress: siteConfig.offices.head.streetAddress,
          addressLocality: siteConfig.offices.head.city,
          addressRegion: siteConfig.offices.region,
          postalCode: siteConfig.offices.head.postalCode,
          addressCountry: siteConfig.offices.country,
        },
        telephone: siteConfig.contact.landlineRaw,
      },
    ],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: siteConfig.officeHours.days,
        opens: siteConfig.officeHours.opens,
        closes: siteConfig.officeHours.closes,
      },
    ],
    knowsAbout: [
      'Agricultural Tractors',
      'Kubota Tractors',
      'Deutz-Fahr Tractors',
      'Mahindra Tractors',
      'Hydraulic Excavators',
      'Backhoe Loaders',
      'CASE Construction',
      'Road Rollers and Soil Compactors',
      'Combine Harvesters',
    ],
  };
}

export function buildContactPageSchema(origin: string, path = '/contact') {
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    '@id': `${origin}${path}#webpage`,
    name: `Contact ${siteConfig.name}`,
    url: `${origin}${path}`,
    mainEntity: {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: siteConfig.legalName,
      url: origin,
      email: siteConfig.contact.email,
      contactPoint: [
        {
          '@type': 'ContactPoint',
          telephone: siteConfig.contact.primaryPhoneRaw,
          contactType: 'customer service',
          areaServed: siteConfig.offices.region,
        },
        {
          '@type': 'ContactPoint',
          telephone: siteConfig.contact.secondaryPhoneRaw,
          contactType: 'sales',
          areaServed: siteConfig.offices.region,
        },
      ],
    },
  };
}

export function buildWebsiteSchema(origin: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${origin}/#website`,
    publisher: { '@id': `${origin}/#organization` },
    name: siteConfig.name,
    alternateName: `${siteConfig.name} Gujarat Machinery`,
    url: origin,
  };
}
