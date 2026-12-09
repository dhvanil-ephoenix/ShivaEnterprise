import { pageMetadata } from './src/config/page-metadata';
import type { NextConfig } from 'next';
import path from 'path';
import { readdirSync } from 'node:fs';
import { IMAGE_REMOTE_PATTERNS } from './src/config/media';

// These existing pages are private or redirect to their canonical location.
const excludedPages = new Set<string>([
  ...Object.values(pageMetadata).filter((page) => 'noIndex' in page && page.noIndex).map((page) => page.path),
]);

function discoverPublicPages(directory: string, route = ''): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isFile()) {
      return /^page\.(tsx?|jsx?)$/.test(entry.name) && !excludedPages.has(route)
        ? [route || '/']
        : [];
    }
    if (!entry.isDirectory() || /^[\[@_]/.test(entry.name) || entry.name.startsWith('(.')) return [];
    const childRoute = entry.name.startsWith('(') ? route : route + '/' + entry.name;
    return discoverPublicPages(path.join(directory, entry.name), childRoute);
  });
}

const nextConfig: NextConfig = {
  env: {
    SITEMAP_PUBLIC_PAGES: JSON.stringify(discoverPublicPages(path.join(__dirname, 'src/app'))),
  },
  devIndicators: false,
  turbopack: {
    root: path.resolve(__dirname),
  },
  allowedDevOrigins: process.env.ALLOWED_DEV_ORIGINS?.split(',').map(origin => origin.trim()).filter(Boolean),
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    qualities: [75, 80, 85, 92, 95],
    remotePatterns: IMAGE_REMOTE_PATTERNS,
  },
  async redirects() {
    return [
      {
        source: '/llm.txt',
        destination: '/llms.txt',
        permanent: true,
      },
      {
        source: '/machinery',
        destination: '/products',
        permanent: true,
      },
      {
        source: '/categories',
        destination: '/products',
        permanent: true,
      },
    ];
  },
};

// Next.js configuration for Shiva Enterprise
export default nextConfig;
