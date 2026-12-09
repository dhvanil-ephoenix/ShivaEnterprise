const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-typescript.cjs');

test('category slugs have a single Next.js route entry point', () => {
  const segment = path.join(__dirname, '../src/app/categories/[slug]');
  assert.ok(fs.existsSync(path.join(segment, 'page.tsx')));
  assert.ok(fs.readdirSync(segment).every((name) => !/^route\.(?:[jt]sx?)$/.test(name)));
});

function loadSeo() {
  return load('src/config/seo.ts', {
    globals: { process: { env: { NEXT_PUBLIC_SITE_URL: 'https://catalog.example.com' } } },
  });
}

test('document titles distinguish catalog routes and landing pages', () => {
  const { buildPageMetadata } = loadSeo();
  const { pageMetadata } = load('src/config/page-metadata.ts');
  const pages = [
    ...Object.values(pageMetadata).filter(page => !page.noIndex),
  ];
  const titles = pages.map(page => buildPageMetadata({ description: '', ...page }).title);
  assert.equal(new Set(titles).size, pages.length);
  for (const title of titles) assert.ok(title.length >= 30 && title.length <= 60, title);
});

test('buildPageMetadata sets canonical, openGraph, twitter, and safe image fallback', () => {
  const { buildPageMetadata } = loadSeo();

  const withCustomImage = buildPageMetadata({
    title: 'Sample Product | Shiva Enterprise',
    description: 'Dynamic description',
    path: '/products/sample-product',
    imageUrl: 'https://assets.test/machine.jpg',
    imageAlt: 'Sample Product',
  });
  assert.equal(withCustomImage.alternates.canonical, 'https://catalog.example.com/products/sample-product');
  assert.equal(withCustomImage.openGraph.images[0].url, 'https://assets.test/machine.jpg');
  assert.equal(withCustomImage.twitter.card, 'summary_large_image');
  assert.equal(withCustomImage.twitter.images[0], 'https://assets.test/machine.jpg');

  const withInvalidImage = buildPageMetadata({
    title: 'Fallback',
    description: 'Desc',
    path: '/about',
    imageUrl: 'http://[::invalid',
  });
  assert.match(withInvalidImage.openGraph.images[0].url, /\/images\/blog\/tractor-field\.jpg$/);
  assert.equal(withInvalidImage.robots, undefined);

  const noIndexMeta = buildPageMetadata({
    title: 'Private',
    description: 'Private',
    path: '/inquiries',
    noIndex: true,
  });
  assert.equal(noIndexMeta.robots.index, false);
  assert.equal(noIndexMeta.robots.follow, false);
});

test('buildBreadcrumbSchema builds sequential Schema.org BreadcrumbList items', () => {
  const { buildBreadcrumbSchema } = loadSeo();
  const schema = buildBreadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Categories', path: '/categories' },
    { name: 'Tractor', path: '/categories/tractor' },
  ]);
  assert.equal(schema['@type'], 'BreadcrumbList');
  assert.equal(schema.itemListElement.length, 3);
  assert.equal(schema.itemListElement[0].position, 1);
  assert.equal(schema.itemListElement[2].position, 3);
  assert.match(schema.itemListElement[2].item, /\/categories\/tractor$/);
});

test('robots advertises the sitemap on the requested domain and blocks API routes', async () => {
  const { GET } = load('src/app/robots.txt/route.ts');
  for (const origin of ['https://machinery.example.com', 'https://machinery.example.co']) {
    const response = GET(new Request(origin + '/robots.txt'));
    const rules = (await response.text()).split('\n');
    assert.ok(rules.includes('User-agent: *'));
    assert.ok(rules.includes('Disallow: /api/'));
    assert.ok(!rules.includes('Disallow: /inquiries'));
    assert.ok(!rules.some((line) => /^host:/i.test(line)));
    assert.ok(rules.includes('Sitemap: ' + origin + '/sitemap.xml'));
  }
});

test('product metadata generates dynamic fallback description when descriptionIntro is missing', async () => {
  const catalog = {
    available: true,
    categories: [{ id: 'c1', name: 'Tractor', slug: 'tractor', parentId: null, productCount: 1, imageUrl: null }],
    brands: [{ id: 'b1', name: 'Kubota', slug: 'kubota', logoUrl: null }],
    products: [
      {
        id: 'p1',
        title: 'Kubota MU4501',
        slug: 'kubota-mu4501',
        horsepower: '45',
        variant: '4WD',
        colours: ['Orange'],
        series: { id: 's1', name: 'MU Series' },
        specPdfUrl: null,
        descriptionIntro: null,
        category: { id: 'c1', name: 'Tractor', slug: 'tractor' },
        brand: { id: 'b1', name: 'Kubota', slug: 'kubota' },
        images: [{ id: 'm1', key: 'k', url: 'https://assets.test/kubota.jpg', sortOrder: 0 }],
        specSections: [],
      },
    ],
  };

  const productPage = load('src/app/products/[slug]/page.tsx', {
    mocks: {
      '@/lib/server/request-origin': { getRequestOrigin: async () => 'https://catalog.example.co' },
      '@/lib/data': {
        getCatalogSnapshot: async () => catalog,
        getProductBySlug: async (slug) => catalog.products.find((p) => p.slug === slug) || null,
      },
      '@/shared/components/common/json-ld': {
        JsonLd: () => null,
      },
      '@/features/catalog/components/product-detail-view': {
        ProductCatalogUnavailable: () => null,
        ProductDetailView: () => null,
      },
    },
    globals: { React: require('react') },
    compilerOptions: { jsx: require('typescript').JsxEmit.ReactJSX },
  });

  const meta = await productPage.generateMetadata({ params: Promise.resolve({ slug: 'kubota-mu4501' }) });
  assert.match(meta.description, /Kubota MU4501/);
  assert.match(meta.description, /45 HP/);
  assert.match(meta.description, /4WD/);
  assert.equal(meta.alternates.canonical, 'https://catalog.example.co/products/kubota-mu4501');
  assert.equal(meta.openGraph.images[0].url, 'https://catalog.example.co/og/product/kubota-mu4501');
  assert.equal(meta.openGraph.images[0].width, 1200);
  assert.equal(meta.openGraph.images[0].height, 630);
  assert.equal(meta.twitter.images[0], 'https://catalog.example.co/og/product/kubota-mu4501');

  catalog.products[0].descriptionIntro = 'Tractors for sale.';
  const withSharedIntro = await productPage.generateMetadata({ params: Promise.resolve({ slug: 'kubota-mu4501' }) });
  assert.ok(withSharedIntro.description.startsWith('Kubota MU4501. Tractors for sale.'));
  assert.ok(withSharedIntro.description.length >= 80 && withSharedIntro.description.length <= 160);

  catalog.products[0].descriptionIntro = 'General catalogue introduction. '.repeat(8) + 'Kubota MU4501 has a 45 HP engine.';
  const withLongIntro = await productPage.generateMetadata({ params: Promise.resolve({ slug: 'kubota-mu4501' }) });
  assert.ok(withLongIntro.description.startsWith('Kubota MU4501 has a 45 HP engine.'));
  assert.ok(withLongIntro.description.length >= 80 && withLongIntro.description.length <= 160);
});

test('category SEO descriptions use current saved catalog copy', () => {
  const { categoryDescription } = load('src/lib/catalog-navigation.ts');
  assert.equal(categoryDescription([
    { descriptionIntro: '' },
    { descriptionIntro: 'Saved product description from the admin panel.' },
  ], 'Saved category'), 'Saved product description from the admin panel.');
  assert.equal(categoryDescription([], 'Saved category'), 'Browse Saved category models, images and specifications.');
  assert.equal(categoryDescription([{ descriptionIntro: 'word '.repeat(90) }], 'Saved category').length, 260);
});

test('page, social and structured-data URLs follow each domain on consecutive requests', async () => {
  const seo = load('src/config/seo.ts');
  let host;
  const { getRequestOrigin } = load('src/lib/server/request-origin.ts', {
    mocks: { 'next/headers': { headers: async () => new Headers({ host }) } },
  });
  for (host of ['catalog.example.com', 'catalog.example.co', 'localhost:3002']) {
    const origin = await getRequestOrigin();
    assert.equal(origin, (host.startsWith('localhost:') ? 'http://' : 'https://') + host);
    const meta = seo.buildPageMetadata({ title: 'Model', description: 'Specs', path: '/products/model' }, origin);
    assert.equal(meta.alternates.canonical, origin + '/products/model');
    assert.equal(meta.openGraph.url, meta.alternates.canonical);
    assert.ok(meta.twitter.images[0].startsWith(origin + '/'));
    assert.equal(seo.buildRootMetadata(origin).metadataBase.origin, origin);
    assert.equal(seo.buildOrganizationSchema(origin).url, origin);
    assert.equal(seo.buildWebsiteSchema(origin).publisher['@id'], origin + '/#organization');
    assert.equal(seo.buildContactPageSchema(origin).url, origin + '/contact');
    assert.equal(seo.buildBreadcrumbSchema([{ name: 'Home', path: '/' }], origin).itemListElement[0].item, origin);
  }
});

test('comparison converts explicit units while retaining ranges and compound specifications', () => {
  const { comparableValue } = load('src/lib/comparable-value.ts');
  assert.equal(comparableValue('1.8 m'), '1800 mm');
  assert.equal(comparableValue('180 cm'), '1800 mm');
  assert.equal(comparableValue('45 HP @ 2100 rpm'), '45 HP @ 2100 rpm');
  assert.equal(comparableValue('5-10 L'), '5-10 L');
});

test('published pages use their canonical URL and Gujarati language alternates', () => {
  const { buildPageMetadata } = load('src/config/seo.ts');
  const origin = 'https://machinery.example.co';
  for (const path of ['/', '/about', '/contact']) {
    const metadata = buildPageMetadata({ title: 'Test', description: 'Test', path }, origin);
    assert.equal(metadata.alternates.canonical, origin + path);
    assert.equal(metadata.alternates.languages.gu, origin + (path === '/' ? '/gu' : '/gu' + path));
  }
});

test('brochure references only include reachable public documents from the media host', async () => {
  let calls = 0;
  const { verifiedBrochure } = load('src/lib/server/verified-brochure.ts', {
    mocks: { 'next/cache': { unstable_cache: fn => fn } },
    globals: {
      AbortController,
      fetch: async url => {
        calls++;
        return new Response(null, {
          status: url.endsWith('gone') ? 404 : 200,
          headers: { 'content-type': url.endsWith('photo') ? 'image/png' : 'application/pdf' },
        });
      },
    },
  });
  assert.equal(await verifiedBrochure('https://other.example/doc'), null);
  assert.equal(calls, 0);
  const base = 'https://res.cloudinary.com/doc/';
  assert.equal(await verifiedBrochure(base + 'pdf'), base + 'pdf');
  assert.equal(await verifiedBrochure(base + 'photo'), null);
  assert.equal(await verifiedBrochure(base + 'gone'), null);
});

test('all public pages and Gujarati pages configure distinct 1200x630 dynamic Open Graph routes', () => {
  const { buildPageMetadata, buildRootMetadata } = loadSeo();
  const { pageMetadata } = load('src/config/page-metadata.ts');
  const { gujaratiPages, gujaratiPath } = load('src/config/localized-pages.ts');
  const origin = 'https://machinery.example.co';

  const rootMeta = buildRootMetadata(origin);
  assert.equal(rootMeta.openGraph.images[0].url, '/og/page/home');
  assert.equal(rootMeta.openGraph.images[0].width, 1200);
  assert.equal(rootMeta.openGraph.images[0].height, 630);

  const publicEntries = Object.values(pageMetadata).filter((page) => !page.noIndex);
  const ogUrls = [];
  for (const page of publicEntries) {
    const meta = buildPageMetadata(page, origin);
    assert.match(meta.openGraph.images[0].url, /\/og\/page\/[a-z-]+$/);
    assert.equal(meta.openGraph.images[0].width, 1200);
    assert.equal(meta.openGraph.images[0].height, 630);
    ogUrls.push(meta.openGraph.images[0].url);
  }
  assert.equal(new Set(ogUrls).size, publicEntries.length);

  for (const [basePath, guPage] of Object.entries(gujaratiPages)) {
    const meta = buildPageMetadata({ ...guPage, path: gujaratiPath(basePath) }, origin);
    assert.match(meta.openGraph.images[0].url, /\/og\/page\/gu-[a-z-]+$/);
    assert.equal(meta.openGraph.images[0].width, 1200);
    assert.equal(meta.openGraph.images[0].height, 630);
    ogUrls.push(meta.openGraph.images[0].url);
  }
  assert.equal(new Set(ogUrls).size, publicEntries.length + Object.keys(gujaratiPages).length);
});

test('OG image routes return 404 for unknown paths and 503 when backend data is offline', async () => {
  globalThis.shivaOgImageCache?.clear();
  let renderCalls = 0;

  class MockImageResponse extends Response {
    constructor(element, options) {
      renderCalls += 1;
      super(Uint8Array.from([137, 80, 78, 71]), {
        status: 200,
        headers: { 'Content-Type': 'image/png', ...(options?.headers ?? {}) },
      });
      this.element = element;
    }
  }

  const ogAssetsMock = {
    loadOgFonts: async () => [],
    loadOgLogoDataUri: async () => 'data:image/png;base64,AA==',
    resolveOgPhoto: async () => ({ dataUri: 'data:image/jpeg;base64,AA==', isFallback: true }),
    loadPublicPhotoDataUri: async () => 'data:image/jpeg;base64,AA==',
  };

  let catalog = {
    available: true,
    categories: [{ id: 'c1', name: 'Tractor', slug: 'tractor', parentId: null, productCount: 1, imageUrl: null }],
    brands: [{ id: 'b1', name: 'Kubota', slug: 'kubota', logoUrl: null }],
    products: [
      {
        id: 'p1',
        title: 'Kubota MU4501',
        slug: 'kubota-mu4501',
        horsepower: '45',
        variant: '4WD',
        colours: ['Orange'],
        series: { id: 's1', name: 'MU Series' },
        specPdfUrl: null,
        descriptionIntro: 'Reliable 45 HP tractor.',
        category: { id: 'c1', name: 'Tractor', slug: 'tractor' },
        brand: { id: 'b1', name: 'Kubota', slug: 'kubota' },
        images: [{ id: 'm1', key: 'k', url: 'https://assets.test/kubota.jpg', sortOrder: 0 }],
        specSections: [],
      },
    ],
  };

  let blogContent = {
    settings: { blogArticleIds: ['a1'] },
    topics: [],
    articles: [
      {
        id: 'a1',
        slug: 'tractor-guide',
        previousSlugs: ['old-tractor-guide'],
        kind: 'category',
        topics: ['tractor'],
        title: 'Tractor Buying Guide',
        summary: 'How to choose a tractor.',
        image: null,
        imageAlt: '',
        sections: [{ id: 's1', title: 'Engine', body: 'Check torque.' }],
      },
    ],
  };

  const sharedMocks = {
    'server-only': {},
    'next/og': { ImageResponse: MockImageResponse },
    '@/lib/og/og-assets': ogAssetsMock,
    '@/lib/data': { getCatalogSnapshot: async () => catalog },
    '@/features/blog/public-content': {
      getBlogPublicContent: async () => {
        if (!blogContent) throw new Error('offline');
        return blogContent;
      },
      journalPost: (post) => post,
      journalSectionFields: { featured: 'featuredArticleIds', latest: 'latestBlogArticleIds', news: 'latestNewsArticleIds' },
    },
  };
  const compilerOptions = { jsx: require('typescript').JsxEmit.ReactJSX };

  const productOg = load('src/app/og/product/[slug]/route.tsx', { mocks: sharedMocks, compilerOptions });
  const blogOg = load('src/app/og/blog/[slug]/route.tsx', { mocks: sharedMocks, compilerOptions });
  const catalogOg = load('src/app/og/catalog/route.tsx', { mocks: sharedMocks, compilerOptions });
  const pageOg = load('src/app/og/page/[slug]/route.tsx', { mocks: sharedMocks, compilerOptions });

  const missingProduct = await productOg.GET(new Request('https://example.com/og/product/anything-you-type'), {
    params: Promise.resolve({ slug: 'anything-you-type' }),
  });
  assert.equal(missingProduct.status, 404);
  assert.equal(missingProduct.headers.get('Cache-Control'), 'no-store');
  assert.equal(renderCalls, 0);

  const malformedProduct = await productOg.GET(new Request('https://example.com/og/product/%E0%A4%A'), {
    params: Promise.resolve({ slug: '%E0%A4%A' }),
  });
  assert.equal(malformedProduct.status, 404);

  const validProduct = await productOg.GET(new Request('https://example.com/og/product/kubota-mu4501'), {
    params: Promise.resolve({ slug: 'kubota-mu4501' }),
  });
  assert.equal(validProduct.status, 200);
  assert.equal(validProduct.headers.get('Content-Type'), 'image/png');
  assert.equal(renderCalls, 1);

  const missingBlog = await blogOg.GET(new Request('https://example.com/og/blog/anything-you-type'), {
    params: Promise.resolve({ slug: 'anything-you-type' }),
  });
  assert.equal(missingBlog.status, 404);
  assert.equal(renderCalls, 1);

  const validBlog = await blogOg.GET(new Request('https://example.com/og/blog/tractor-guide'), {
    params: Promise.resolve({ slug: 'tractor-guide' }),
  });
  assert.equal(validBlog.status, 200);
  assert.equal(renderCalls, 2);

  const missingCategory = await catalogOg.GET(new Request('https://example.com/og/catalog?category=anything-you-type'));
  assert.equal(missingCategory.status, 404);
  const missingBrand = await catalogOg.GET(new Request('https://example.com/og/catalog?brand=anything-you-type'));
  assert.equal(missingBrand.status, 404);
  const validCatalog = await catalogOg.GET(new Request('https://example.com/og/catalog?category=tractor'));
  assert.equal(validCatalog.status, 200);
  const allCatalog = await catalogOg.GET(new Request('https://example.com/og/catalog'));
  assert.equal(allCatalog.status, 200);

  assert.equal(pageOg.dynamicParams, false);
  const missingPage = await pageOg.GET(new Request('https://example.com/og/page/anything-you-type'), {
    params: Promise.resolve({ slug: 'anything-you-type' }),
  });
  assert.equal(missingPage.status, 404);
  const validPage = await pageOg.GET(new Request('https://example.com/og/page/home'), {
    params: Promise.resolve({ slug: 'home' }),
  });
  assert.equal(validPage.status, 200);

  // Old product slug in previousSlugs resolves to the product OG image too.
  catalog = {
    ...catalog,
    products: [{ ...catalog.products[0], slug: 'kubota-mu4501-4wd', previousSlugs: ['kubota-mu4501'] }],
  };
  const renamedProductOg = await productOg.GET(new Request('https://example.com/og/product/kubota-mu4501'), {
    params: Promise.resolve({ slug: 'kubota-mu4501' }),
  });
  assert.equal(renamedProductOg.status, 200);

  // Removing a previously cached product returns 404 immediately rather than serving stale PNG.
  catalog = { ...catalog, products: [] };
  const deletedProduct = await productOg.GET(new Request('https://example.com/og/product/kubota-mu4501-4wd'), {
    params: Promise.resolve({ slug: 'kubota-mu4501-4wd' }),
  });
  assert.equal(deletedProduct.status, 404);

  // Unavailable backend returns 503 instead of inventing fallback OG images.
  catalog = { available: false, categories: [], brands: [], products: [] };
  blogContent = null;
  const offlineProduct = await productOg.GET(new Request('https://example.com/og/product/kubota-mu4501'), {
    params: Promise.resolve({ slug: 'kubota-mu4501' }),
  });
  assert.equal(offlineProduct.status, 503);
  assert.equal(offlineProduct.headers.get('Retry-After'), '60');
  const offlineCatalog = await catalogOg.GET(new Request('https://example.com/og/catalog'));
  assert.equal(offlineCatalog.status, 503);
  const offlineBlog = await blogOg.GET(new Request('https://example.com/og/blog/tractor-guide'), {
    params: Promise.resolve({ slug: 'tractor-guide' }),
  });
  assert.equal(offlineBlog.status, 503);
});

test('products page metadata ignores invalid filter parameters for its OG image URL', async () => {
  const catalog = {
    available: true,
    categories: [{ id: 'c1', name: 'Tractor', slug: 'tractor', parentId: null, productCount: 1, imageUrl: null }],
    brands: [{ id: 'b1', name: 'Kubota', slug: 'kubota', logoUrl: null }],
    products: [
      {
        id: 'p1',
        title: 'Kubota MU4501',
        slug: 'kubota-mu4501',
        category: { id: 'c1', name: 'Tractor', slug: 'tractor' },
        brand: { id: 'b1', name: 'Kubota', slug: 'kubota' },
        images: [],
        specSections: [],
      },
    ],
  };

  const productsPage = load('src/app/products/page.tsx', {
    mocks: {
      '@/lib/server/request-origin': { getRequestOrigin: async () => 'https://catalog.example.co' },
      '@/lib/data': { getCatalogSnapshot: async () => catalog },
      '@/features/catalog/components/catalog-page-schema': { CatalogPageSchema: () => null },
      '@/features/catalog/components/products-catalog-view': { ProductsCatalogView: () => null },
    },
    globals: { React: require('react') },
    compilerOptions: { jsx: require('typescript').JsxEmit.ReactJSX },
  });

  const validMeta = await productsPage.generateMetadata({ searchParams: Promise.resolve({ category: 'tractor' }) });
  assert.equal(validMeta.openGraph.images[0].url, 'https://catalog.example.co/og/catalog?category=tractor');

  const invalidMeta = await productsPage.generateMetadata({ searchParams: Promise.resolve({ category: 'anything-you-type' }) });
  assert.equal(invalidMeta.openGraph.images[0].url, 'https://catalog.example.co/og/page/products');
});

test('dynamic product, category, brand, and tractor redirects handle old slugs, brand routes, and 404s', async () => {
  let catalog = {
    available: true,
    categories: [{ id: 'c1', name: 'Tractors', slug: 'tractors', parentId: null, productCount: 1, imageUrl: null }],
    brands: [{ id: 'b1', name: 'Kubota', slug: 'kubota', logoUrl: null }],
    products: [
      {
        id: 'p1',
        title: 'Kubota MU4501 4WD',
        slug: 'kubota-mu4501-4wd',
        previousSlugs: ['kubota-mu4501'],
        horsepower: '45',
        variant: '4WD',
        colours: ['Orange'],
        series: { id: 's1', name: 'MU Series' },
        specPdfUrl: null,
        descriptionIntro: 'Reliable 45 HP tractor.',
        category: { id: 'c1', name: 'Tractors', slug: 'tractors' },
        brand: { id: 'b1', name: 'Kubota', slug: 'kubota' },
        images: [],
        specSections: [],
      },
    ],
  };

  const makeNavError = (code, target) => Object.assign(new Error(code), { code, target });
  const navMock = {
    notFound: () => { throw makeNavError('NOT_FOUND'); },
    permanentRedirect: (target) => { throw makeNavError('REDIRECT', target); },
  };
  const sharedMocks = {
    'server-only': {},
    'next/navigation': navMock,
    '@/lib/server/request-origin': { getRequestOrigin: async () => 'https://catalog.example.co' },
    '@/lib/data': {
      getCatalogSnapshot: async () => catalog,
      getProductBySlug: async (slug) =>
        catalog.products.find((p) => p.slug === slug) ||
        catalog.products.find((p) => p.id === slug) ||
        catalog.products.find((p) => p.previousSlugs?.includes(slug)) ||
        null,
    },
    '@/shared/components/common/json-ld': { JsonLd: () => null },
    '@/features/catalog/components/product-detail-view': {
      ProductCatalogUnavailable: () => ({ unavailable: true }),
      ProductDetailView: () => null,
    },
  };
  const compilerOptions = { jsx: require('typescript').JsxEmit.ReactJSX };
  const globals = { React: require('react') };

  const productPage = load('src/app/products/[slug]/page.tsx', { mocks: sharedMocks, compilerOptions, globals });
  const categoryRedirect = load('src/app/categories/[slug]/page.tsx', { mocks: sharedMocks, compilerOptions, globals });
  const categoryModelsRedirect = load('src/app/categories/[slug]/models/page.tsx', { mocks: sharedMocks, compilerOptions, globals });
  const categoryBrandRedirect = load('src/app/categories/[slug]/brands/[brand]/page.tsx', { mocks: sharedMocks, compilerOptions, globals });
  const brandRedirect = load('src/app/brands/[slug]/page.tsx', { mocks: sharedMocks, compilerOptions, globals });
  const tractorsRoute = load('src/app/tractors/route.ts', { mocks: sharedMocks, compilerOptions });

  await assert.rejects(
    () => productPage.default({ params: Promise.resolve({ slug: 'kubota-mu4501' }) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products/kubota-mu4501-4wd',
  );
  await assert.rejects(
    () => productPage.default({ params: Promise.resolve({ slug: 'kubota' }) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products?brand=kubota',
  );
  const brandMeta = await productPage.generateMetadata({ params: Promise.resolve({ slug: 'kubota' }) });
  assert.equal(brandMeta.alternates.canonical, 'https://catalog.example.co/products?brand=kubota');
  assert.equal(brandMeta.openGraph.images[0].url, 'https://catalog.example.co/og/catalog?brand=kubota');
  await assert.rejects(
    () => productPage.default({ params: Promise.resolve({ slug: 'anything-you-type' }) }),
    (err) => err.code === 'NOT_FOUND',
  );

  await assert.rejects(
    () => categoryRedirect.default({ params: Promise.resolve({ slug: 'tractors' }), searchParams: Promise.resolve({ page: '2' }) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products?category=tractors&page=2',
  );
  await assert.rejects(
    () => categoryRedirect.default({ params: Promise.resolve({ slug: 'kubota-mu4501' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products/kubota-mu4501-4wd',
  );
  await assert.rejects(
    () => categoryRedirect.default({ params: Promise.resolve({ slug: 'missing-cat' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'NOT_FOUND',
  );

  await assert.rejects(
    () => categoryModelsRedirect.default({ params: Promise.resolve({ slug: 'tractors' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products?category=tractors',
  );
  await assert.rejects(
    () => categoryModelsRedirect.default({ params: Promise.resolve({ slug: 'missing-cat' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'NOT_FOUND',
  );

  await assert.rejects(
    () => categoryBrandRedirect.default({ params: Promise.resolve({ slug: 'tractors', brand: 'kubota' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products?category=tractors&brand=kubota',
  );
  await assert.rejects(
    () => categoryBrandRedirect.default({ params: Promise.resolve({ slug: 'tractors', brand: 'missing-brand' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'NOT_FOUND',
  );

  await assert.rejects(
    () => brandRedirect.default({ params: Promise.resolve({ slug: 'kubota' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'REDIRECT' && err.target === '/products?brand=kubota',
  );
  await assert.rejects(
    () => brandRedirect.default({ params: Promise.resolve({ slug: 'missing-brand' }), searchParams: Promise.resolve({}) }),
    (err) => err.code === 'NOT_FOUND',
  );

  const tractorsRes = await tractorsRoute.GET(new Request('https://catalog.example.co/tractors?utm=1'));
  assert.equal(tractorsRes.status, 308);
  assert.equal(tractorsRes.headers.get('Location'), '/products?category=tractors&utm=1');

  catalog = { available: false, categories: [], brands: [], products: [] };
  const offlineTractors = await tractorsRoute.GET(new Request('https://catalog.example.co/tractors'));
  assert.equal(offlineTractors.status, 503);
  const offlineCategory = await categoryRedirect.default({ params: Promise.resolve({ slug: 'tractors' }), searchParams: Promise.resolve({}) });
  assert.deepEqual(offlineCategory.type({}), { unavailable: true });

  catalog = { available: true, categories: [], brands: [], products: [] };
  const missingTractors = await tractorsRoute.GET(new Request('https://catalog.example.co/tractors'));
  assert.equal(missingTractors.status, 404);
});

function readPngSize(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

test('Next.js serves dedicated favicon and Apple icons alongside the manifest icons', () => {
  const appDir = path.join(__dirname, '..', 'src', 'app');
  const icoBuffer = fs.readFileSync(path.join(appDir, 'favicon.ico'));
  assert.equal(icoBuffer.readUInt16LE(0), 0);
  assert.equal(icoBuffer.readUInt16LE(2), 1);
  const icoCount = icoBuffer.readUInt16LE(4);
  const icoSizes = Array.from({ length: icoCount }, (_, index) => {
    const entry = 6 + index * 16;
    const width = icoBuffer[entry] || 256;
    const height = icoBuffer[entry + 1] || 256;
    const length = icoBuffer.readUInt32LE(entry + 8);
    const offset = icoBuffer.readUInt32LE(entry + 12);
    assert.ok(offset >= 6 + icoCount * 16 && offset + length <= icoBuffer.length);
    assert.equal(width, height);
    assert.deepEqual(readPngSize(icoBuffer.subarray(offset, offset + length)), { width, height });
    return width;
  });
  assert.deepEqual(icoSizes, [96, 48, 32, 16]);
  assert.deepEqual(readPngSize(fs.readFileSync(path.join(appDir, 'apple-icon.png'))), { width: 180, height: 180 });

  const { siteConfig } = load('src/config/site.config.ts');
  const { buildRootMetadata, viewport } = loadSeo();
  const { default: buildManifest } = load('src/app/manifest.ts');

  const manifest = buildManifest();
  assert.equal(manifest.name, siteConfig.name);
  assert.equal(manifest.short_name, siteConfig.name);
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, viewport.themeColor);
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

  for (const icon of manifest.icons) {
    const iconPath = path.join(__dirname, '..', 'public', icon.src.replace(/^\/+/, ''));
    const { width, height } = readPngSize(fs.readFileSync(iconPath));
    assert.equal(width, height);
    assert.equal(`${width}x${height}`, icon.sizes);
  }
  assert.ok(manifest.icons.some((icon) => icon.sizes === '192x192' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'any'));
  assert.ok(manifest.icons.some((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable'));

  const rootMeta = buildRootMetadata('https://catalog.example.com');
  assert.equal(rootMeta.manifest, '/manifest.webmanifest');
  assert.equal(rootMeta.icons, undefined);
});
