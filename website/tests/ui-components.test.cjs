const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');
const load = require('./helpers/load-typescript.cjs');

const copy = {
  'common.catalog_empty_title': 'No catalog items',
  'common.catalog_empty_desc': 'Check back later.',
  'common.catalog_offline_title': 'Catalog unavailable',
  'common.catalog_offline_desc': 'Please try again later.',
};
const { CatalogEmptyState } = load('src/shared/components/common/catalog-empty-state.tsx', {
  mocks: {
    '@/context/language-context': {
      useLanguage: () => ({ t: (key) => copy[key] || key }),
    },
  },
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
});

test('product breadcrumb uses links for Home and Products and dashes between labels', () => {
  const product = {
    id: 'loader', slug: '430zx-plus-jcb-loader', title: '430ZX Plus JCB Loader',
    category: { id: 'wheel-loader', name: 'Wheel Loader', slug: 'wheel-loader' },
    brand: { id: 'jcb', name: 'JCB', slug: 'jcb' },
    images: [],
  };
  const catalog = { available: true, categories: [product.category], brands: [product.brand], products: [product] };
  const labels = require('../src/messages/en.json');
  const { ProductDetailView } = load('src/features/catalog/components/product-detail-view.tsx', {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
    mocks: {
      '@/context/catalog-context': { useCatalog: () => catalog },
      '@/context/language-context': { useLanguage: () => ({ t: key => key.split('.').reduce((v, k) => v?.[k], labels) || key }) },
      'lenis/react': { useLenis: () => undefined },
      './product-image-gallery': { ProductImageGallery: () => null },
      './specification-inquiry': { SpecificationInquiry: () => null },
    },
  });
  const markup = renderToStaticMarkup(React.createElement(ProductDetailView, { origin: 'https://example.test', product }));
  const trail = markup.match(/<nav\b[^>]*><ol\b.*?<\/ol><\/nav>/s)?.[0];
  assert.ok(trail);
  assert.deepEqual([...trail.matchAll(/<a[^>]*href="([^"]+)">/g)].map(match => match[1]), ['/', '/products']);
  assert.match(trail, /<span>Wheel Loader<\/span>/);
  assert.match(trail, /<span>JCB<\/span>/);
  assert.match(trail, /aria-current="page">430ZX Plus JCB Loader<\/span>/);
  assert.equal((trail.match(/<svg\b/g) || []).length, 2);
  assert.equal((trail.match(/aria-hidden="true">\u2013<\/span>/g) || []).length, 2);
});

test('shared catalog empty state renders available-catalog copy from its prop', () => {
  const markup = renderToStaticMarkup(React.createElement(CatalogEmptyState, { available: true }));
  assert.match(markup, /No catalog items/);
  assert.match(markup, /Check back later\./);
  assert.doesNotMatch(markup, /Catalog unavailable/);
});

test('shared catalog empty state renders offline copy and compact spacing from props', () => {
  const markup = renderToStaticMarkup(React.createElement(CatalogEmptyState, { available: false, compact: true }));
  assert.match(markup, /Catalog unavailable/);
  assert.match(markup, /Please try again later\./);
  assert.match(markup, /site-card-padding-compact/);
});
