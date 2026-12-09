const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');
const load = require('./helpers/load-typescript.cjs');

function render(catalog, locale = 'en') {
  const messages = require(`../src/messages/${locale}.json`);
  const translate = (key, params = {}) => {
    const value = key.split('.').reduce((node, part) => node?.[part], messages) ?? key.split('.').reduce((node, part) => node?.[part], require('../src/messages/en.json'));
    assert.equal(typeof value, 'string', `Missing ${locale} copy: ${key}`);
    return value.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
  };
  const { TemplateHomePage } = load('src/features/home/components/template-home-page.tsx', {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
    mocks: {
      '@/context/language-context': { useLanguage: () => ({ t: translate, locale }) },
      '@/context/catalog-context': { useCatalog: () => catalog },
      '../lib/use-arco-motion': { useArcoMotion() {} },
      'lenis/react': { useLenis() {} },
      './template-home-page.module.css': new Proxy({}, { get: (_, key) => key === '__esModule' ? false : String(key) }),
      'next/image': ({ src, alt }) => React.createElement('img', { src, alt }),
      'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
      '@/shared/components/common/no-image-placeholder': { SafeImage: ({ src, alt }) => src ? React.createElement('img', { src, alt }) : React.createElement('span', null, 'Missing media') },
      '@/shared/utils/contact-inquiry': { goToContactInquiry() {} },
    },
  });
  return renderToStaticMarkup(React.createElement(TemplateHomePage));
}

const snapshot = {
  available: true,
  categories: [
    { id: 'root', name: 'Saved machinery', slug: 'saved-machinery', parentId: null, productCount: 1, imageUrl: '/saved-category.jpg' },
    { id: 'child', name: 'Saved company', slug: 'saved-company', parentId: 'root', productCount: 1 },
    { id: 'other', name: 'Other machines', slug: 'other', parentId: null, productCount: 1 },
  ],
  brands: [{ id: 'brand', name: 'Demo Construction Brand', slug: 'saved-brand', logoUrl: '/saved-logo.jpg' }],
  products: [
    { id: 'machine', title: 'Saved model 85', slug: 'saved-model-85', horsepower: '85', images: [{ url: '/saved-model.jpg' }], category: { id: 'child', name: 'Saved company' }, brand: { id: 'brand', name: 'Demo Construction Brand' }, descriptionIntro: 'Saved machine description.' },
    { id: 'other-model', title: 'Other saved model', slug: 'other-model', images: [], category: { id: 'other', name: 'Other machines' } },
  ],
};

for (const locale of ['en', 'gu', 'es']) {
  test(`homepage renders live catalog, working destinations and translated copy in ${locale}`, () => {
    const html = render(snapshot, locale);
    const { CONTACT_OFFICES } = load('src/config/contact.ts');
    const corporate = CONTACT_OFFICES.find(office => office.id === 'corporate');
    assert.ok(html.includes('<address>' + corporate.address + '</address>'));
    assert.match(html, /href="\/products\?category=saved-machinery"/);
    assert.match(html, /href="\/products\?brand=saved-brand"/);
    assert.match(html, /href="\/contact#contact-form"/);
    assert.match(html, /\/saved-category.jpg/);
    const allItems = require(`../src/messages/${locale}.json`).home.categories.view_all_items;
    const catalogLinks = html.match(/<a\b[^>]*href="\/products"[^>]*>[\s\S]*?<\/a>/g) ?? [];
    assert.equal(catalogLinks.filter(link => link.includes(allItems)).length, 1);
    assert.doesNotMatch(html, /Burrow|Vet care|Unsplash/);
  });
}

test('the catalog rail keeps category order and the brand strip directly follows FAQ', () => {
  const html = render(snapshot);
  const start = html.indexOf('<section id="categories"');
  assert.ok(start >= 0);
  const remainder = html.slice(start);
  const categories = remainder.split('</section>')[0];
  assert.deepEqual([...categories.matchAll(/href="\/products\?category=([^"]+)"/g)].map(match => match[1]),
    ['saved-machinery', 'other']);
  assert.match(remainder.slice(categories.length), /^<\/section><section id="workshop"/);
  const faqStart = html.indexOf('<section id="faq"');
  assert.ok(faqStart >= 0);
  assert.match(html.slice(faqStart).split('</section>')[1], /^<section id="brands"/);
  assert.equal(html.split('<section id="brands"').length - 1, 1);
});

test('Hot Products follows Categories and includes only starred products with a saved photo', () => {
  assert.doesNotMatch(render(snapshot), /id="hot-products"/);
  const products = snapshot.products.map(product => ({ ...product, isHot: true }));
  const html = render({ ...snapshot, products });
  const section = html.match(/<section id="hot-products"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.ok(html.indexOf('id="categories"') < html.indexOf(section));
  assert.ok(html.indexOf(section) < html.indexOf('id="brands"'));
  assert.match(section, /<h2[^>]*>Hot Products<\/h2>/);
  assert.match(section, /<a[^>]*href="\/products"[^>]*>View more/);
  assert.match(section, /<h3[^>]*>Saved model 85<\/h3>/);
  assert.match(section, /href="\/products\/saved-model-85"/);
  assert.doesNotMatch(section, /Other saved model/);
  assert.doesNotMatch(render({ ...snapshot, products: [products[1]] }), /id="hot-products"/);
});

test('Hot Products shows at most four photographed selections', () => {
  const products = Array.from({ length: 5 }, (_, index) => ({
    ...snapshot.products[0],
    id: `hot-${index}`,
    slug: `hot-${index}`,
    isHot: true,
  }));
  const section = render({ ...snapshot, products }).match(/<section id="hot-products"[\s\S]*?<\/section>/)?.[0];
  assert.ok(section);
  assert.equal([...section.matchAll(/href="\/products\/hot-/g)].length, 4);
  assert.doesNotMatch(section, /href="\/products\/hot-4"/);
});

test('removed machinery range section stays off the homepage while the catalog remains reachable', () => {
  const catalog = {
    ...snapshot,
    categories: [
      ...snapshot.categories,
      { id: 'third', name: 'Third machines', slug: 'third', parentId: null, productCount: 1 },
      { id: 'fourth', name: 'Fourth machines', slug: 'fourth', parentId: null, productCount: 1 },
    ],
  };
  const html = render(catalog, 'en');
  assert.doesNotMatch(html, /<section id="details"/);
  assert.doesNotMatch(html, /<section id="battery"/);
  assert.match(html, /href="\/products"/);
});

test('empty/offline catalog renders without stale products, brands or invented category images', () => {
  for (const available of [true, false]) {
    const html = render({ available, categories: [], brands: [], products: [] });
    assert.doesNotMatch(html, /Saved model|saved-category.jpg|saved-logo.jpg/);
    assert.match(html, /role="status"/);
    assert.match(html, /href="\/products"/);
  }
});
