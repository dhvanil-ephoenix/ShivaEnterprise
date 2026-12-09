const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = require('./helpers/load-typescript.cjs');

const mockBlogContent = {
  getBlogPublicContent: async () => ({ articles: [{ slug: 'managed-guide', title: 'Machinery guide', summary: 'A published guide.' }] }),
};

function sampleCatalog() {
  return {
    available: true,
    categories: [
      { id: 'cat-tractor', name: 'Tractor', slug: 'tractor', parentId: null, productCount: 2, imageUrl: null },
      { id: 'cat-kubota', name: 'KUBOTA Tractor', slug: 'tractor-kubota', parentId: 'cat-tractor', productCount: 1, imageUrl: null },
      { id: 'cat-exc', name: 'Excavator', slug: 'excavator', parentId: null, productCount: 1, imageUrl: null },
    ],
    brands: [
      { id: 'b-kubota', name: 'Kubota', slug: 'kubota', logoUrl: 'https://assets.test/kubota.png' },
      { id: 'b-hyundai', name: 'Hyundai', slug: 'hyundai', logoUrl: null },
    ],
    products: [
      {
        id: 'p-1',
        title: 'Kubota MU4501 [4WD]\nSpecial',
        slug: 'kubota-mu4501-4wd',
        horsepower: '45 HP',
        variant: '4WD',
        colours: ['Orange'],
        series: { id: 's-1', name: 'MU Series' },
        specPdfUrl: 'https://assets.test/mu4501.pdf',
        descriptionIntro: 'High torque agricultural tractor built for wet and dry cultivation.',
        category: { id: 'cat-kubota', name: 'KUBOTA Tractor', slug: 'tractor-kubota' },
        brand: { id: 'b-kubota', name: 'Kubota', slug: 'kubota' },
        images: [],
        specSections: [
          {
            name: 'Engine',
            fields: [
              { key: 'Horsepower', value: '45 HP' },
              { key: 'Cylinders', value: '4' },
            ],
          },
        ],
      },
      {
        id: 'p-2',
        title: 'Mahindra Yuvo Tech+',
        slug: 'mahindra-yuvo-tech',
        horsepower: '47 HP',
        variant: '2WD',
        colours: [],
        series: null,
        specPdfUrl: null,
        descriptionIntro: 'Reliable utility tractor.',
        category: { id: 'cat-tractor', name: 'Tractor', slug: 'tractor' },
        brand: null,
        images: [],
        specSections: [],
      },
      {
        id: 'p-3',
        title: 'Hyundai 220 LC-7',
        slug: 'hyundai-220-lc-7',
        horsepower: null,
        variant: null,
        colours: [],
        series: null,
        specPdfUrl: null,
        descriptionIntro: 'Heavy quarry hydraulic excavator.',
        category: { id: 'cat-exc', name: 'Excavator', slug: 'excavator' },
        brand: { id: 'b-hyundai', name: 'Hyundai', slug: 'hyundai' },
        images: [],
        specSections: [],
      },
    ],
  };
}

test('static public/llms.txt is removed so dynamic route handler owns /llms.txt', () => {
  assert.equal(fs.existsSync(path.join(__dirname, '../public/llms.txt')), false);
});

test('buildLlmsTxt follows llmstxt.org structure and renders live catalog updates dynamically', () => {
  const { buildLlmsTxt } = load('src/lib/server/llms-txt.ts', {
    mocks: { 'server-only': {} },
  });

  const catalog = sampleCatalog();
  const output = buildLlmsTxt(catalog, {
    baseUrl: 'https://shiva-enterprise-website.vercel.app/',
    publicPages: ['/', '/products', '/brands', '/about', '/contact', '/privacy', '/terms'],
  });

  assert.match(output, /^# Shiva Enterprise\n/);
  assert.doesNotMatch(output, /\[YouTube\]\(https:\/\/youtube\.com\)/);
  assert.match(output, /\n> Supplier of agricultural tractors/);
  assert.match(output, /2 root categories, 3 total collections, 2 brands, 3 published models/);
  assert.match(output, /## Machinery Categories/);
  assert.match(output, /\[Tractor\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\?category=tractor\): 2 models/);
  assert.match(output, /\[Excavator\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\?category=excavator\): 1 model/);
  assert.match(output, /## Machinery Brands/);
  assert.match(output, /\[Kubota\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\?brand=kubota\): 1 model/);
  assert.match(output, /\[Full Machinery Catalog \(llms-full\.txt\)\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/llms-full\.txt\)/);
  assert.match(output, /## Optional/);
  assert.match(output, /\[Privacy Policy\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/privacy\)/);

  // Adding a new category/brand/product immediately updates output without static edits.
  catalog.categories.push({
    id: 'cat-harvester',
    name: 'Harvester',
    slug: 'harvestor',
    parentId: null,
    productCount: 1,
    imageUrl: null,
  });
  catalog.products.push({
    id: 'p-4',
    title: 'Kubota DC-68G',
    slug: 'kubota-dc-68g',
    horsepower: '68 HP',
    variant: null,
    colours: [],
    series: null,
    specPdfUrl: null,
    descriptionIntro: null,
    category: { id: 'cat-harvester', name: 'Harvester', slug: 'harvestor' },
    brand: { id: 'b-kubota', name: 'Kubota', slug: 'kubota' },
    images: [],
    specSections: [],
  });

  const updated = buildLlmsTxt(catalog, { baseUrl: 'https://shiva-enterprise-website.vercel.app' });
  assert.match(updated, /3 root categories, 4 total collections, 2 brands, 4 published models/);
  assert.match(updated, /\[Harvester\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\?category=harvestor\): 1 model/);
  assert.match(updated, /\[Kubota\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\?brand=kubota\): 2 models/);
});

test('buildLlmsFullTxt escapes markdown labels, preserves all models, specs, and 100% of sitemap URLs', async () => {
  const { buildLlmsFullTxt } = load('src/lib/server/llms-txt.ts', {
    mocks: { 'server-only': {} },
  });

  const catalog = sampleCatalog();
  catalog.categories.push({
    id: 'cat-kubota-neo',
    name: 'Neo Series',
    slug: 'tractor-kubota-neo',
    parentId: 'cat-kubota',
    productCount: 1,
    imageUrl: null,
  });
  catalog.products[0].category = { id: 'cat-kubota-neo', name: 'Neo Series', slug: 'tractor-kubota-neo' };

  const publicPages = ['/', '/products', '/brands', '/about', '/contact', '/privacy', '/terms'];
  const output = buildLlmsFullTxt(catalog, {
    baseUrl: 'https://shiva-enterprise-website.vercel.app',
    publicPages,
  });

  assert.match(output, /## Complete Machinery Catalog/);
  assert.match(
    output,
    /\[Kubota MU4501 \\\[4WD\\\] Special\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\/kubota-mu4501-4wd\)/,
  );
  assert.match(output, /Power: 45 HP \| Variant: 4WD \| Series: MU Series \| Colours: Orange \| Spec PDF: https:\/\/assets\.test\/mu4501\.pdf/);
  assert.match(output, /Specs: Horsepower: 45 HP; Cylinders: 4/);
  assert.match(output, /\[Mahindra Yuvo Tech\+\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\/mahindra-yuvo-tech\)/);
  assert.match(output, /\[Hyundai 220 LC-7\]\(https:\/\/shiva-enterprise-website\.vercel\.app\/products\/hyundai-220-lc-7\)/);

  // Verify every URL produced by sitemap.ts is present in llms-full.txt
  process.env.SITEMAP_PUBLIC_PAGES = JSON.stringify(publicPages);
  const sitemapMod = load('src/lib/server/sitemap.ts', {
    mocks: {
      'server-only': {},
      '@/lib/data': { getCatalogSnapshot: async () => catalog },
      '@/config/site.config': { siteConfig: { siteUrl: 'https://shiva-enterprise-website.vercel.app' } },
    },
  });
  const sitemapEntries = sitemapMod.buildSitemap(catalog, 'https://shiva-enterprise-website.vercel.app');
  const fullUrls = new Set(
    [...output.matchAll(/https:\/\/shiva-enterprise-website\.vercel\.app[^\s)>\]]*/g)]
      .map((m) => m[0].replace(/\/+$/, '') || 'https://shiva-enterprise-website.vercel.app'),
  );
  const missing = sitemapEntries
    .map((entry) => entry.url.replace(/\/+$/, '') || 'https://shiva-enterprise-website.vercel.app')
    .filter((url) => !fullUrls.has(url));
  assert.deepEqual([...missing], []);
});

test('route handlers return 200 with must-revalidate when online and 503 no-store without invented items when offline', async () => {
  let state = sampleCatalog();
  const mockData = { getCatalogSnapshot: async () => state };
  const llmsRoute = load('src/app/llms.txt/route.ts', {
    mocks: { 'server-only': {}, '@/lib/data': mockData },
  });
  const llmsFullRoute = load('src/app/llms-full.txt/route.ts', {
    mocks: { '@/features/blog/public-content': mockBlogContent, '@/lib/server/verified-brochure': { catalogWithVerifiedBrochures: async c => c }, 'server-only': {}, '@/lib/data': mockData },
  });

  assert.notEqual(llmsRoute.dynamic, 'force-dynamic');
  assert.notEqual(llmsFullRoute.dynamic, 'force-dynamic');

  const okRes = await llmsRoute.GET(new Request('https://catalog.example.co/llms.txt'));
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(okRes.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
  const okBody = await okRes.text();
  assert.match(okBody, /## Machinery Categories/);
  assert.ok(okBody.includes('https://catalog.example.co/products'));
  const full = await llmsFullRoute.GET(new Request('https://catalog.example.co/llms-full.txt'));
  const fullBody = await full.text();
  assert.match(fullBody, /\/blogs\/read\/managed-guide/);
  assert.doesNotMatch(fullBody, /\/blogs\/read\/choosing-a-tractor/);
  assert.equal(okRes.headers.get('link'), '<https://catalog.example.co/llms.txt>; rel="canonical"');

  state = { available: false, categories: [], products: [], brands: [] };
  const offlineRes = await llmsRoute.GET(new Request('https://catalog.example.co/llms.txt'));
  assert.equal(offlineRes.status, 503);
  assert.equal(offlineRes.headers.get('cache-control'), 'no-store');
  assert.equal(offlineRes.headers.get('retry-after'), '60');
  const offlineBody = await offlineRes.text();
  assert.match(offlineBody, /Temporarily unavailable/);
  assert.doesNotMatch(offlineBody, /Kubota MU4501/);

  const offlineFullRes = await llmsFullRoute.GET(new Request('https://catalog.example.co/llms-full.txt'));
  assert.equal(offlineFullRes.status, 503);
});

test('sitemap lists products, omits retired collection and image URLs, and signals an outage', async (t) => {
  const catalog = sampleCatalog();
  catalog.products[0].slug = 'tractor';
  const image = { url: '/machine.jpg?width=800&format=webp' };
  catalog.products[0].images = [image, image, { url: 'data:image/png,broken' }];
  const previous = process.env.SITEMAP_PUBLIC_PAGES;
  process.env.SITEMAP_PUBLIC_PAGES = '["/"]';
  t.after(() => {
    if (previous === undefined) delete process.env.SITEMAP_PUBLIC_PAGES;
    else process.env.SITEMAP_PUBLIC_PAGES = previous;
  });
  const { GET } = load('src/app/sitemap.xml/route.ts', {
    mocks: { '@/features/blog/public-content': mockBlogContent, '@/lib/data': { getCatalogSnapshot: async () => catalog } },
  });
  const request = new Request('https://machinery.example.co/sitemap.xml');
  const response = await GET(request);
  assert.equal(response.status, 200);
  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.ok(locs.length > 0);
  assert.ok(locs.every(([, url]) => new URL(url).origin === new URL(request.url).origin));
  assert.doesNotMatch(xml, /\/categories|\/brands\/|\/products\?/);
  assert.match(xml, /\/blogs\/read\/managed-guide/);
  assert.doesNotMatch(xml, /\/blogs\/read\/choosing-a-tractor/);
  assert.match(xml, /\/products\/tractor<\/loc>/);
  assert.doesNotMatch(xml, /xmlns:image|<image:|machine\.jpg|data:image/);
  catalog.available = false;
  const offline = await GET(request);
  assert.equal(offline.status, 503);
  assert.equal(offline.headers.get('retry-after'), '60');
  assert.equal(offline.headers.get('cache-control'), 'no-store');
});
