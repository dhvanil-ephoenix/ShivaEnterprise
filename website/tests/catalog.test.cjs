const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-typescript.cjs');

function loadCatalog() {
  const state = { online: true, requests: [], invalid: false, networkError: false,
    snapshot: { available: true,
      categories: [{ id: 'root', name: 'Admin category', slug: 'admin-category', parentId: null,
        productCount: 1, imageUrl: 'https://media.test/photo' }],
      products: [{ id: 'p1', title: 'Admin machine', slug: 'admin-machine',
        descriptionIntro: 'Saved description', horsepower: '85', variant: '4WD', colours: ['Green'],
        series: { id: 's1', name: 'Model' }, specPdfUrl: 'https://media.test/brochure',
        category: { id: 'root', name: 'Admin category', slug: 'admin-category' },
        brand: { id: 'b1', name: 'Brand', slug: 'brand' },
        images: [{ id: 'm1', key: 'photo', url: 'https://media.test/photo', sortOrder: 0 }],
        specSections: [{ name: 'Engine', fields: [{ key: 'Power', value: '85' }] }],
      }], brands: [{ id: 'b1', name: 'Brand', slug: 'brand', logoUrl: null }],
    },
  };
  let cached;
  let now = Date.now();
  const invalidate = () => { cached = undefined; };
  const api = load('src/lib/data.ts', {
    mocks: {
      'server-only': {}, react: { cache: (fn) => fn },
      'next/cache': { unstable_cache: (fn) => async () => {
        if (!cached) cached = await fn();
        return cached;
      } },
      'next/server': { connection: async () => {} },
      pg: { Pool: class { constructor() { throw new Error('Website must not query the database'); } } },
    },
    globals: { Date: { now: () => now },
      process: { env: { BACKEND_API_URL: 'http://backend.test', CATALOG_ORGANIZATION_SLUG: 'test-org' } },
      console: { warn() {} }, fetch: async (url, options) => {
      state.requests.push({ url, options });
      if (state.networkError) throw new Error('Connection refused');
      return { ok: state.online, json: async () => state.invalid ? { available: true } : structuredClone(state.snapshot) };
    } },
  });
  return { state, api, invalidate, advance: (ms) => { now += ms; } };
}

test('catalog pages consume the backend snapshot without extra health or database calls', async () => {
  const { state, api } = loadCatalog();
  const data = await api.getCatalogSnapshot();
  assert.equal(JSON.stringify(data), JSON.stringify(state.snapshot));
  assert.equal(state.requests.length, 1);
  assert.equal(state.requests[0].url, 'http://backend.test/api/catalog?org=test-org');
  assert.equal(state.requests[0].options.cache, 'no-store');
  assert.equal((await api.getCategoryWithProducts('admin-category')).products.length, 1);
  assert.equal((await api.getProductBySlug('admin-machine')).series.name, 'Model');
  assert.equal(await api.getProductBySlug('unknown'), null);
});

test('next refresh sees backend invalidation, including removed images and unpublished products', async () => {
  const { state, api, invalidate } = loadCatalog();
  assert.equal((await api.getCatalogSnapshot()).products[0].images.length, 1);
  state.snapshot.products[0].title = 'Updated machine';
  state.snapshot.products[0].images = [];
  state.snapshot.products[0].specPdfUrl = null;
  state.snapshot.categories[0].imageUrl = null;
  invalidate();
  const updated = await api.getCatalogSnapshot();
  assert.equal(updated.products[0].title, 'Updated machine');
  assert.equal(updated.products[0].images.length, 0);
  assert.equal(updated.products[0].specPdfUrl, null);
  assert.equal(updated.categories[0].imageUrl, null);
  state.snapshot.products = [];
  state.snapshot.categories[0].productCount = 0;
  invalidate();
  assert.equal((await api.getCatalogSnapshot()).products.length, 0);
  assert.equal((await api.getCatalogSnapshot()).categories[0].productCount, 0);
});

for (const failure of ['online', 'invalid', 'networkError', 'unavailable']) {
  test(`a cold catalog with ${failure} failure pauses upstream retries before recovering`, async () => {
    const { state, api, advance } = loadCatalog();
    if (failure === 'online') state.online = false;
    else if (failure === 'unavailable') state.snapshot.available = false;
    else state[failure] = true;
    const result = await api.getCatalogSnapshot();
    assert.equal(result.available, false);
    assert.equal(result.products.length + result.categories.length + result.brands.length, 0);
    assert.equal(state.requests.length, 1);
    assert.equal(api.getCatalogRetryAfterSeconds(), 30);
    state.online = true; state.invalid = false; state.networkError = false; state.snapshot.available = true;
    assert.equal((await api.getCatalogSnapshot()).available, false);
    assert.equal(state.requests.length, 1);
    advance(30_000);
    assert.equal((await api.getCatalogSnapshot()).products[0].title, 'Admin machine');
  });
}

test('an outage after cache invalidation retains the current products and coalesces retries', async () => {
  const { state, api, invalidate } = loadCatalog();
  const before = await api.refreshCatalogSnapshot();
  state.networkError = true;
  invalidate();

  const during = await Promise.all(Array.from({ length: 6 }, () => api.refreshCatalogSnapshot()));
  assert.ok(during.every((value) => value === before));
  assert.equal(state.requests.length, 2);
  assert.equal(api.getCatalogRetryAfterSeconds(), 30);

  assert.equal((await api.refreshCatalogSnapshot({ retryNow: true })).available, false);
  assert.equal((await api.refreshCatalogSnapshot()).products[0].title, before.products[0].title);

  state.networkError = false;
  state.snapshot.products[0].title = 'Saved while the site was refreshing';
  invalidate();
  assert.equal((await api.refreshCatalogSnapshot({ retryNow: true })).products[0].title,
    'Saved while the site was refreshing');
  assert.equal(api.getCatalogRetryAfterSeconds(), 0);
});

test('the catalog route gives a saved snapshot to browsers with an outage retry hint', async () => {
  const { GET } = load('src/app/api/catalog/route.ts', {
    mocks: {
      'next/server': { NextResponse: Response },
      '@/lib/data': {
        getCatalogRetryAfterSeconds: () => 23,
        refreshCatalogSnapshot: async () => ({ available: true, categories: [], products: [], brands: [] }),
      },
    },
  });
  const response = await GET();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('X-Catalog-Retry-After'), '23');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal((await response.json()).available, true);
});

test('an unavailable event source responds with a terminal status for native retries', async () => {
  const { GET } = load('src/app/api/catalog/events/route.ts', {
    mocks: {
      '@/config/server': { catalogApiUrl: 'http://backend.test', organizationSlug: 'test-org' },
    },
    globals: { AbortController, fetch: async () => { throw new Error('Connection refused'); } },
  });
  const response = await GET(new Request('http://website.test/api/catalog/events'));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('a valid empty catalog is available and does not invent products or images', async () => {
  const { state, api } = loadCatalog();
  state.snapshot = { available: true, products: [], categories: [], brands: [] };
  const result = await api.getCatalogSnapshot();
  assert.equal(result.available, true);
  assert.equal(result.products.length + result.categories.length + result.brands.length, 0);
});

test('brands use the catalog snapshot and the webhook marks public content stale without expiring it', async () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const ts = require('typescript');

  const brandsPage = load('src/app/brands/page.tsx', {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
    mocks: {
      '@/lib/server/request-origin': { getRequestOrigin: async () => 'https://catalog.example.co' },
      '@/config/seo': { buildPageMetadata: () => ({}) },
      '@/config/page-metadata': { pageMetadata: { '/brands': { title: 'Brands', description: 'Brands' } } },
      '@/features/brands/components/brand-directory-view': { BrandDirectoryView: () => null },
      '@/features/brands/lib/brand-directory': { buildBrandDirectoryItems: () => [] },
      '@/features/catalog/components/catalog-page-schema': { CatalogPageSchema: () => null },
      '@/lib/catalog-navigation': { brandPath: (slug) => `/products?brand=${slug}` },
      '@/lib/data': { getCatalogSnapshot: async () => ({ available: true, categories: [], products: [], brands: [] }) },
    },
  });
  assert.notEqual(brandsPage.dynamic, 'force-dynamic');

  const liveCatalog = {
    available: true,
    categories: [{ id: 'c1', name: 'Tractor', slug: 'tractor', parentId: null, sortOrder: 1, productCount: 1, imageUrl: null }],
    brands: [{ id: 'b2', name: 'Live Brand', slug: 'live-brand', logoUrl: null }],
    products: [{ id: 'p1', title: 'Live Model 99', slug: 'live-model-99', category: { id: 'c1', name: 'Tractor', slug: 'tractor' }, brand: { id: 'b2', name: 'Live Brand', slug: 'live-brand' }, images: [] }],
  };
  const { BrandDirectoryView } = load('src/features/brands/components/brand-directory-view.tsx', {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
    mocks: {
      '@/context/catalog-context': { useCatalog: () => liveCatalog },
      '@/context/language-context': { useLanguage: () => ({ t: (key, params = {}) => `${key}:${JSON.stringify(params)}` }) },
      'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
      './brand-compass': { BrandCompass: ({ brands }) => React.createElement('span', { 'data-compass-count': brands.length }) },
      '@/features/catalog/components/catalog-card-caption': { CatalogCardFace: ({ title, description }) => React.createElement('div', null, `${title}::${description}`) },
      '@/features/catalog/components/catalog-reveal': { revealCatalogItem: () => {} },
    },
  });
  const html = renderToStaticMarkup(React.createElement(BrandDirectoryView, {
    brands: [{ id: 'b1', name: 'Old Brand', slug: 'old-brand', logo: null, modelCount: 0, modelPreview: '' }],
  }));
  assert.match(html, /Live Brand::Live Model 99/);
  assert.doesNotMatch(html, /Old Brand/);

  const calls = [];
  const prevSecret = process.env.CATALOG_REVALIDATE_SECRET;
  process.env.CATALOG_REVALIDATE_SECRET = 'test-secret';
  try {
    const route = load('src/app/api/revalidate-catalog/route.ts', {
      globals: { Buffer },
      mocks: {
        'next/cache': {
          revalidateTag: (tag, profile) => calls.push(['tag', tag, profile]),
          revalidatePath: (path, type) => calls.push(['path', path, type]),
        },
        '@/lib/data': {
          CATALOG_CACHE_TAG: 'public-catalog',
          refreshCatalogSnapshot: async () => {
            calls.push(['read', 'catalog']);
            return { available: true, categories: [], products: [], brands: [] };
          },
        },
        '@/features/blog/public-content': {
          BLOG_PUBLIC_CONTENT_CACHE_TAG: 'public-blog',
          getBlogPublicContent: async () => { calls.push(['read', 'blog']); },
        },
        '@/features/home/lib/testimonials': {
          TESTIMONIALS_CACHE_TAG: 'public-testimonials',
          getTestimonials: async () => { calls.push(['read', 'testimonials']); },
        },
        '@/lib/og/og-cache': {
          clearOgImageCache: () => { calls.push(['ogCache', 'clear']); },
        },
      },
    });
    const res = await route.POST(new Request('https://catalog.example.co/api/revalidate-catalog', {
      method: 'POST',
      headers: { authorization: 'Bearer test-secret' },
    }));
    assert.equal(res.status, 200);
    assert.deepEqual(calls, [
      ['tag', 'public-catalog', 'max'],
      ['tag', 'public-blog', 'max'],
      ['tag', 'public-testimonials', 'max'],
      ['path', '/', 'layout'],
      ['ogCache', 'clear'],
      ['read', 'catalog'],
      ['read', 'blog'],
      ['read', 'testimonials'],
    ]);

    const ogCache = load('src/lib/og/og-cache.ts', { mocks: { 'server-only': {} } });
    let ogRenders = 0;
    const renderPng = async () => {
      ogRenders += 1;
      return new Response(Uint8Array.from([137, 80, 78, 71]), { status: 200 });
    };
    await ogCache.getOrRenderCachedOgPng('product:test', renderPng, {});
    await ogCache.getOrRenderCachedOgPng('product:test', renderPng, {});
    assert.equal(ogRenders, 1);
    ogCache.clearOgImageCache();
    await ogCache.getOrRenderCachedOgPng('product:test', renderPng, {});
    assert.equal(ogRenders, 2);
  } finally {
    if (prevSecret === undefined) delete process.env.CATALOG_REVALIDATE_SECRET;
    else process.env.CATALOG_REVALIDATE_SECRET = prevSecret;
  }
});
