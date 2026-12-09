import { siteConfig } from './site.config';

export const pageMetadata = {
  '/about': {
    title: `About Us | ${siteConfig.name} - Heavy Machinery & Tractors Gujarat`,
    description:
      `Learn about ${siteConfig.name}, a Gujarat supplier of agricultural tractors, implements, and heavy construction equipment.`,
    path: '/about',
    imageUrl: '/og/page/about',
    imageAlt: `About ${siteConfig.name} — 15+ Years of Machinery Trust`,
  },
  '/brands': {
    title: `Our Machinery Brands | ${siteConfig.name}`,
    description: `Browse agricultural and construction machinery brands at ${siteConfig.name}. Compare models and enquire about the equipment you need.`,
    path: '/brands',
    imageUrl: '/og/page/brands',
    imageAlt: `18+ Global Machinery Brands at ${siteConfig.name}`,
  },
  '/products': {
    title: `All Machinery Products | ${siteConfig.name}`,
    description:
      `Browse the complete ${siteConfig.name} catalog of agricultural tractors, excavators, loaders, and implements. Filter by category, brand, or model.`,
    path: '/products',
    imageUrl: '/og/page/products',
    imageAlt: `Complete Machinery Catalog — ${siteConfig.name}`,
  },
  '/contact': {
    title: `Machinery Enquiries | Contact ${siteConfig.name}`,
    description: `Contact ${siteConfig.name} about ${siteConfig.tagline.toLowerCase()}. Call ${siteConfig.contact.primaryPhone} or email ${siteConfig.contact.email}.`,
    path: '/contact',
    imageUrl: '/og/page/contact',
    imageAlt: `Contact ${siteConfig.name} — Machinery Enquiries & Export Support`,
  },
  '/inquiries': {
    title: `Inquiries | ${siteConfig.name}`,
    description: `Private inquiry management for ${siteConfig.name}.`,
    path: '/inquiries',
    noIndex: true,
  },
  '/blogs': {
    title: `Machinery Journal | ${siteConfig.name}`,
    description: 'Read practical articles about agricultural and construction machinery, individual models and brands.',
    path: '/blogs',
    imageUrl: '/og/page/blogs',
    imageAlt: `${siteConfig.name} Machinery Journal & Guides`,
  },
  '/': {
    title: `Farm & Construction Machinery | ${siteConfig.name}`,
    description: `${siteConfig.name} — ${siteConfig.tagline}, serving customers across ${siteConfig.offices.region}, India.`,
    path: '/',
    imageUrl: '/og/page/home',
    imageAlt: `${siteConfig.name} — 15+ Years Experience in Construction & Agricultural Machinery`,
  },
  '/privacy': {
    title: `Privacy Policy | ${siteConfig.name}`,
    description: `Learn how ${siteConfig.name} handles information shared through website inquiries and contact options.`,
    path: '/privacy',
    imageUrl: '/og/page/privacy',
    imageAlt: `Privacy Policy — ${siteConfig.name}`,
  },
  '/terms': {
    title: `Terms & Conditions | ${siteConfig.name}`,
    description: `Website use, product information, availability, and inquiry terms for ${siteConfig.name}.`,
    path: '/terms',
    imageUrl: '/og/page/terms',
    imageAlt: `Terms & Conditions — ${siteConfig.name}`,
  },
} as const;
