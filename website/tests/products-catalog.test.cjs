const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');
const load = require('./helpers/load-typescript.cjs');

const messages = require('../src/messages/en.json');

function translateKey(key, params = {}) {
  const value = key.split('.').reduce((node, part) => node?.[part], messages);
  const text = typeof value === 'string' ? value : key;
  return text.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
}

function buildTestCatalog(totalExtraTractors = 11) {
  const categories = [
    { id: 'cat-excavator', slug: 'excavator', name: 'Excavator', parentId: null, sortOrder: 2, productCount: 1, imageUrl: null },
    { id: 'cat-tractor', slug: 'tractor', name: 'Tractor', parentId: null, sortOrder: 1, productCount: 2 + totalExtraTractors, imageUrl: null },
    { id: 'cat-empty', slug: 'empty-cat', name: 'Empty Category', parentId: null, sortOrder: 3, productCount: 0, imageUrl: null },
  ];
  const brands = [
    { id: 'brand-kubota', slug: 'kubota', name: 'Kubota', logoUrl: 'https://assets.test/kubota.png' },
    { id: 'brand-hyundai', slug: 'hyundai', name: 'Hyundai', logoUrl: 'https://assets.test/hyundai.png' },
    { id: 'brand-mahindra', slug: 'mahindra', name: 'Mahindra', logoUrl: null },
    { id: 'brand-unused', slug: 'unused', name: 'Unused Brand', logoUrl: null },
  ];
  const products = [
    {
      id: 'prod-exc-1',
      slug: 'hyundai-220',
      title: 'Hyundai 220 Excavator',
      sortOrder: 3,
      horsepower: null,
      variant: null,
      series: null,
      descriptionIntro: 'Heavy quarry excavator.',
      category: { id: 'cat-excavator', slug: 'excavator', name: 'Excavator' },
      brand: { id: 'brand-hyundai', slug: 'hyundai', name: 'Hyundai' },
      images: [{ id: 'i1', url: 'https://assets.test/hyundai-220.jpg', key: 'i1', sortOrder: 0 }],
    },
    {
      id: 'prod-trac-first',
      slug: 'kubota-mu4501',
      title: 'Kubota MU4501 4WD',
      sortOrder: 1,
      horsepower: '45 HP',
      variant: '4WD',
      series: { id: 's1', name: 'MU Series' },
      descriptionIntro: 'Flagship agricultural tractor.',
      category: { id: 'cat-tractor', slug: 'tractor', name: 'Tractor' },
      brand: { id: 'brand-kubota', slug: 'kubota', name: 'Kubota' },
      images: [{ id: 'i2', url: 'https://assets.test/kubota-mu4501.jpg', key: 'i2', sortOrder: 0 }],
    },
    {
      id: 'prod-trac-second',
      slug: 'mahindra-yuvo',
      title: 'Mahindra Yuvo Tech',
      sortOrder: 2,
      horsepower: '47 HP',
      variant: '2WD',
      series: null,
      descriptionIntro: 'Versatile field tractor.',
      category: { id: 'cat-tractor', slug: 'tractor', name: 'Tractor' },
      brand: { id: 'brand-mahindra', slug: 'mahindra', name: 'Mahindra' },
      images: [{ id: 'i3', url: 'https://assets.test/mahindra-yuvo.jpg', key: 'i3', sortOrder: 0 }],
    },
    ...Array.from({ length: totalExtraTractors }, (_, index) => ({
      id: `prod-extra-${index + 1}`,
      slug: `extra-tractor-${index + 1}`,
      title: `Kubota Extra ${String(index + 1).padStart(2, '0')}`,
      sortOrder: 10 + index,
      horsepower: '50 HP',
      variant: null,
      series: null,
      descriptionIntro: `Extra tractor model ${index + 1}`,
      category: { id: 'cat-tractor', slug: 'tractor', name: 'Tractor' },
      brand: { id: 'brand-kubota', slug: 'kubota', name: 'Kubota' },
      images: [{ id: `ix-${index}`, url: `https://assets.test/extra-${index + 1}.jpg`, key: `ix-${index}`, sortOrder: 0 }],
    })),
  ];

  return { available: true, categories, brands, products };
}

const normalize = (value) => JSON.parse(JSON.stringify(value));

test('products catalog helper orders by Category sortOrder then Product sortOrder and scopes options accurately', () => {
  const api = load('src/features/catalog/lib/products-catalog.ts');
  const catalog = buildTestCatalog(2);

  const ordered = api.getOrderedCatalogProducts(catalog);
  assert.deepEqual(
    ordered.map((item) => item.slug),
    ['kubota-mu4501', 'mahindra-yuvo', 'extra-tractor-1', 'extra-tractor-2', 'hyundai-220'],
  );

  // Overlapping per-category product sortOrders (1, 2, 3...) stay grouped by category order.
  const grouped = buildTestCatalog(0);
  grouped.products.push({
    id: 'prod-exc-0',
    slug: 'jcb-220lc',
    title: 'JCB 220LC',
    sortOrder: 1,
    horsepower: null,
    variant: null,
    series: null,
    descriptionIntro: 'First excavator.',
    category: { id: 'cat-excavator', slug: 'excavator', name: 'Excavator' },
    brand: { id: 'brand-hyundai', slug: 'hyundai', name: 'Hyundai' },
    images: [],
  });
  assert.deepEqual(
    api.getOrderedCatalogProducts(grouped).map((item) => item.slug),
    ['kubota-mu4501', 'mahindra-yuvo', 'jcb-220lc', 'hyundai-220'],
  );
  // Swapping category order moves that category's products first while keeping 1, 2, 3... order inside.
  grouped.categories[0].sortOrder = 1; // cat-excavator
  grouped.categories[1].sortOrder = 2; // cat-tractor
  assert.deepEqual(
    api.getOrderedCatalogProducts(grouped).map((item) => item.slug),
    ['jcb-220lc', 'hyundai-220', 'kubota-mu4501', 'mahindra-yuvo'],
  );

  // Categories follow sortOrder and skip 0-product categories.
  const categories = api.getProductCategoryOptions(catalog, ordered);
  assert.deepEqual(
    normalize(categories.map((item) => ({ slug: item.slug, count: item.totalCount }))),
    [
      { slug: 'tractor', count: 4 },
      { slug: 'excavator', count: 1 },
    ],
  );

  // All brands exclude unused 0-product brands; Category scoping narrows to Tractor brands only.
  const allBrands = api.getProductBrandOptions(catalog, ordered, null);
  assert.deepEqual(
    normalize(allBrands.map((item) => item.slug)),
    ['hyundai', 'kubota', 'mahindra'],
  );

  const tractorCat = api.resolveCategoryByParam(catalog, 'tractor');
  const tractorBrands = api.getProductBrandOptions(catalog, ordered, tractorCat);
  assert.deepEqual(
    normalize(tractorBrands.map((item) => ({ slug: item.slug, count: item.count }))),
    [
      { slug: 'kubota', count: 3 },
      { slug: 'mahindra', count: 1 },
    ],
  );

  // Combined Category + Brand + Query filtering preserves Admin order.
  const matched = api.filterProductsCatalog(ordered, catalog, {
    categorySlug: 'tractor',
    brandSlug: 'kubota',
    query: '45 hp',
  });
  assert.deepEqual(normalize(matched.map((item) => item.slug)), ['kubota-mu4501']);
});

test('pagination helper slices pages cleanly, clamps out-of-range pages, and builds clean URLs', () => {
  const api = load('src/features/catalog/lib/products-catalog.ts');
  const { buildProductsUrl } = load('src/lib/catalog-navigation.ts');
  const items = Array.from({ length: 29 }, (_, idx) => ({ id: `p${idx + 1}` }));

  const p1 = api.paginateProducts(items, 1, 12);
  assert.equal(p1.currentPage, 1);
  assert.equal(p1.totalPages, 3);
  assert.equal(p1.startIndex, 0);
  assert.equal(p1.endIndex, 12);
  assert.equal(p1.items.length, 12);

  const p2 = api.paginateProducts(items, 2, 12);
  assert.equal(p2.startIndex, 12);
  assert.equal(p2.endIndex, 24);
  assert.equal(p2.items[0].id, 'p13');

  const clampedHigh = api.paginateProducts(items, 99, 12);
  assert.equal(clampedHigh.currentPage, 3);
  assert.equal(clampedHigh.items.length, 5);

  const clampedLow = api.paginateProducts(items, -5, 12);
  assert.equal(clampedLow.currentPage, 1);

  assert.deepEqual(normalize(api.buildPaginationRange(1, 12)), [1, 2, 'ellipsis', 12]);
  assert.deepEqual(normalize(api.buildPaginationRange(6, 12)), [1, 'ellipsis', 5, 6, 7, 'ellipsis', 12]);
  assert.deepEqual(normalize(api.buildPaginationRange(12, 12)), [1, 'ellipsis', 11, 12]);

  assert.equal(buildProductsUrl({ categorySlug: '', brandSlug: '', query: '', page: 1 }), '/products');
  assert.equal(
    buildProductsUrl({ categorySlug: 'tractor', brandSlug: 'kubota', query: '4wd', page: 2 }),
    '/products?category=tractor&brand=kubota&q=4wd&page=2',
  );
});

test('ProductsCatalogView keeps hero-to-card-1 flight animation markers across All, filtered, and paginated states', () => {
  const catalog = buildTestCatalog(11); // 14 products total -> 2 pages at 12 per page

  let params = new URLSearchParams();
  const loadView = (snapshot) =>
    load('src/features/catalog/components/products-catalog-view.tsx', {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
      mocks: {
        'next/navigation': { useSearchParams: () => params },
        '@/context/catalog-context': { useCatalog: () => snapshot },
        '@/context/language-context': { useLanguage: () => ({ t: translateKey, locale: 'en' }) },
        'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
        './catalog-hero-image': {
          CatalogHeroImage: ({ src, alt }) => React.createElement('span', { 'data-hero-photo': src, 'data-hero-alt': alt }),
        },
        './catalog-product-card': {
          CatalogProductCard: ({ product, index, landingRef }) =>
            React.createElement('article', {
              'data-product-slug': product.slug,
              'data-card-index': index,
              'data-landing-card': landingRef ? 'true' : undefined,
            }),
        },
      },
    }).ProductsCatalogView;

  const ProductsCatalogView = loadView(catalog);

  // 1. Default All view: Card #1 follows Admin sortOrder (kubota-mu4501), Card #1 gets hero photo + landingRef, paginated at 12/14
  const defaultHtml = renderToStaticMarkup(React.createElement(ProductsCatalogView, {}));
  assert.match(defaultHtml, /data-flight-grid="true"/);
  assert.match(defaultHtml, /data-hero-photo="https:\/\/assets\.test\/kubota-mu4501\.jpg"/);
  assert.match(defaultHtml, /data-product-slug="kubota-mu4501" data-card-index="0" data-landing-card="true"/);
  assert.equal((defaultHtml.match(/data-landing-card="true"/g) ?? []).length, 1);
  assert.equal((defaultHtml.match(/<article\b/g) ?? []).length, 12);
  assert.match(defaultHtml, /Showing 1–12 of 14 models/);

  // 2. Category filtered: excavator -> hero image updates & landingRef points to hyundai-220
  params = new URLSearchParams('category=excavator');
  const excavatorHtml = renderToStaticMarkup(React.createElement(ProductsCatalogView));
  assert.match(excavatorHtml, /href="\/products">Products<\/a>/);
  assert.match(excavatorHtml, /aria-current="page">Excavator<\/span>/);
  assert.match(excavatorHtml, /data-hero-photo="https:\/\/assets\.test\/hyundai-220\.jpg"/);
  assert.match(excavatorHtml, /data-product-slug="hyundai-220" data-card-index="0" data-landing-card="true"/);

  // 3. Brand filtered: mahindra -> hero image updates & landingRef points to mahindra-yuvo
  params = new URLSearchParams('brand=mahindra');
  const mahindraHtml = renderToStaticMarkup(React.createElement(ProductsCatalogView));
  assert.match(mahindraHtml, /data-hero-photo="https:\/\/assets\.test\/mahindra-yuvo\.jpg"/);
  assert.match(mahindraHtml, /data-product-slug="mahindra-yuvo" data-card-index="0" data-landing-card="true"/);

  // 4. Pagination Page 2: shows items 13-14 (#12 & #13 0-indexed), Card #13 carries Hero photo + landingRef
  params = new URLSearchParams('category=tractor&brand=kubota');
  const combinedHtml = renderToStaticMarkup(React.createElement(ProductsCatalogView));
  assert.match(combinedHtml, /href="\/products\?category=tractor">Tractor<\/a>/);
  assert.match(combinedHtml, /aria-current="page">Kubota<\/span>/);

  params = new URLSearchParams('page=2');
  const page2Html = renderToStaticMarkup(React.createElement(ProductsCatalogView));
  assert.match(page2Html, /Showing 13–14 of 14 models/);
  assert.equal((page2Html.match(/<article\b/g) ?? []).length, 2);
  assert.match(page2Html, /data-product-slug="extra-tractor-11" data-card-index="12" data-landing-card="true"/);
  assert.match(page2Html, /data-hero-photo="https:\/\/assets\.test\/extra-11\.jpg"/);

  // 5. No-match query renders clean empty state
  params = new URLSearchParams('q=no-such-machine');
  const emptyMatchHtml = renderToStaticMarkup(React.createElement(ProductsCatalogView));
  assert.match(emptyMatchHtml, /No matches found\./);
  assert.doesNotMatch(emptyMatchHtml, /data-flight-grid/);

  // 6. Offline catalog renders graceful unavailable state
  const OfflineView = loadView({ available: false, categories: [], brands: [], products: [] });
  const offlineHtml = renderToStaticMarkup(React.createElement(OfflineView, {}));
  assert.match(offlineHtml, /role="status"/);
  assert.doesNotMatch(offlineHtml, /kubota-mu4501/);
});
