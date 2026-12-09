import { cookies, headers } from 'next/headers';
import { getRequestOrigin } from '@/lib/server/request-origin';
import { JsonLd } from '@/shared/components/common/json-ld';
import { buildOrganizationSchema, buildWebsiteSchema, buildRootMetadata } from '@/config/seo';
import './globals.css';
export { viewport } from '@/config/seo';

import { LanguageProvider } from '@/context/language-context';
import { CatalogProvider } from '@/context/catalog-context';
import { getCatalogSnapshot } from '@/lib/data';
import { Navbar } from '@/shared/components/common/navbar';
import { Footer } from '@/shared/components/common/footer';
import { FloatingWhatsApp } from '@/shared/components/common/floating-whatsapp';
import { SiteLoader } from '@/shared/components/common/site-loader';

import { StyledJsxRegistry } from './registry';
import { WebVitals } from '@/shared/components/common/web-vitals';
import { ClientInit } from '@/shared/components/common/client-init';
import { SmoothScrollProvider } from '@/shared/components/common/smooth-scroll-provider';
import { GlobalScrollRevealInit } from '@/shared/components/common/scroll-reveal';

export async function generateMetadata() {
  return buildRootMetadata(await getRequestOrigin());
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const origin = await getRequestOrigin();
  const initialLocale = (await headers()).get('x-site-language') === 'gu' ? 'gu' : (await cookies()).get('shiva_locale')?.value === 'es' ? 'es' : 'en';
  const catalog = await getCatalogSnapshot();
  return (
    <html lang={initialLocale} data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" />
        <script async src="/site-loader.js" />
        <JsonLd data={buildOrganizationSchema(origin)} />
        <JsonLd data={buildWebsiteSchema(origin)} />
      </head>
      <body className="antialiased">
        <StyledJsxRegistry>
          <ClientInit />
          <WebVitals />
          <GlobalScrollRevealInit />
          <SmoothScrollProvider>
            <LanguageProvider initialLocale={initialLocale}>
              <CatalogProvider initialCatalog={catalog}>
                <SiteLoader />
                <div className="site-shell flex flex-col bg-white">
                  <Navbar />
                  <main id="main-content" className="flex-1">{children}</main>
                  <Footer origin={origin} />
                  <FloatingWhatsApp />
                </div>
              </CatalogProvider>
            </LanguageProvider>
          </SmoothScrollProvider>
        </StyledJsxRegistry>
      </body>
    </html>
  );
}
