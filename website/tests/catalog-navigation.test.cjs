const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(
  path.join(__dirname, '../src/lib/catalog-navigation.ts'),
  'utf8',
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const navigationModule = { exports: {} };
vm.runInNewContext(compiled, {
  URLSearchParams,
  module: navigationModule,
  exports: navigationModule.exports,
});
const api = navigationModule.exports;

function fixture() {
  const machine = (id, categoryId, brand = null) => ({
    id,
    slug: id,
    title: id,
    category: { id: categoryId },
    brand,
    images: [],
    specSections: [],
  });
  return {
    available: true,
    categories: [
      { id: 'tractor', slug: 'tractor', name: 'Tractor', parentId: null },
      {
        id: 'kubota-category',
        slug: 'tractor-kubota',
        name: 'KUBOTA Tractor',
        parentId: 'tractor',
      },
      {
        id: 'series',
        slug: 'tractor-kubota-series',
        name: 'Neo',
        parentId: 'kubota-category',
      },
      { id: 'excavator', slug: 'excavator', name: 'Excavator', parentId: null },
    ],
    products: [
      machine('A211N', 'kubota-category'),
      machine('B2441', 'series'),
      machine('Excavator model', 'excavator'),
    ],
    brands: [
      {
        id: 'brand1',
        name: 'Kubota',
        slug: 'kubota',
        logoUrl: 'https://assets.test/kubota.png',
      },
    ],
  };
}

test('main and subcategory cards stay without photos when only their models have images', () => {
  const catalog = fixture();
  catalog.products[1].images = [
    { id: 'image1', url: 'https://assets.test/model.jpg', sortOrder: 0 },
  ];
  const cards = api.getCategoryCards(catalog);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].href, '/products?category=tractor');
  assert.equal(cards[0].products.length, 2);
  assert.equal(cards[0].imageUrl, null);
  assert.equal(cards[1].imageUrl, null);
  const [childCard] = api.getCategoryCollection(catalog, 'tractor').groups;
  assert.equal(childCard.imageUrl, null);
  assert.equal(childCard.products[1].images[0].url, 'https://assets.test/model.jpg');
});

test('saved subcategory cards keep their position and destination when a brand overlaps', () => {
  const catalog = fixture();
  catalog.categories.splice(2, 0, { id: 'second', slug: 'second', name: 'Second', parentId: 'tractor' });
  catalog.products[0].brand = catalog.brands[0];
  catalog.products[1].brand = catalog.brands[0];
  catalog.products.push({ id: 'direct', title: 'Direct', slug: 'direct', category: { id: 'tractor' }, brand: catalog.brands[0], images: [] });
  const groups = api.getCategoryCollection(catalog, 'tractor').groups;
  assert.equal(groups[0].name, 'KUBOTA Tractor');
  assert.equal(groups[0].href, '/products?category=tractor-kubota');
  assert.equal(groups[1].name, 'Second');
});

test('imported company categories lead to all descendant models without inventing brands', () => {
  const catalog = fixture();
  const tractor = api.getCategoryCollection(catalog, 'tractor');
  assert.equal(tractor.groups.length, 1);
  assert.equal(tractor.groups[0].name, 'KUBOTA Tractor');
  assert.equal(tractor.groups[0].href, '/products?category=tractor-kubota');
  assert.equal(tractor.groups[0].products.length, 2);
  assert.equal(tractor.groups[0].logoUrl, null);
  const company = api.getCategoryCollection(catalog, 'tractor-kubota');
  assert.equal(company.products.length, 2);
  assert.equal(company.ancestors[0].slug, 'tractor');
  assert.equal(api.categoryCollectionName(company), 'Tractor / KUBOTA Tractor');
  assert.equal(api.categoryCollectionName(tractor), 'Tractor');
  assert.equal(api.getCategoryCollection(catalog, 'missing'), null);
});

test('admin brands coexist with imported companies and unassigned models stay reachable', () => {
  const catalog = fixture();
  catalog.products.push({
    id: 'direct',
    title: 'New model',
    slug: 'new-model',
    category: { id: 'tractor' },
    brand: catalog.brands[0],
    images: [],
  });
  catalog.products.push({
    id: 'no-brand',
    title: 'Unassigned model',
    slug: 'unassigned',
    category: { id: 'tractor' },
    images: [],
  });
  const collection = api.getCategoryCollection(catalog, 'tractor');
  assert.equal(collection.groups.length, 2);
  const brand = collection.groups.find((group) => group.kind === 'brand');
  assert.equal(brand.href, '/products?category=tractor&brand=kubota');
  assert.equal(brand.logoUrl, 'https://assets.test/kubota.png');
  assert.equal(collection.ungroupedProducts.length, 1);
  assert.equal(collection.ungroupedProducts[0].id, 'no-brand');
  assert.equal(collection.products.length, 4);
  assert.equal(
    api.getBrandCollection(catalog, 'tractor', 'kubota').products.length,
    1,
  );
  assert.equal(api.getBrandCollection(catalog, 'excavator', 'kubota'), null);
});

test('overlapping brand routes still include direct and descendant models', () => {
  const catalog = fixture();
  for (const product of catalog.products.slice(0, 2))
    product.brand = catalog.brands[0];
  catalog.products.push({
    id: 'direct',
    title: 'New model',
    slug: 'new-model',
    category: { id: 'tractor' },
    brand: catalog.brands[0],
    images: [],
  });
  const collection = api.getCategoryCollection(catalog, 'tractor');
  assert.equal(collection.groups.length, 1);
  assert.equal(collection.groups[0].kind, 'category');
  assert.equal(collection.groups[0].products.length, 2);
  assert.equal(collection.ungroupedProducts[0].id, 'direct');
  assert.equal(
    api.getBrandCollection(catalog, 'tractor', 'kubota').products.length,
    3,
  );
});

test('saved category photos and order drive the cards and model collection', () => {
  const catalog = fixture();
  catalog.categories[0].sortOrder = 2;
  catalog.categories[0].imageUrl = 'https://assets.test/tractor-cover.jpg';
  catalog.categories[1].sortOrder = 2;
  catalog.categories[3].sortOrder = 1;
  catalog.categories.push({
    id: 'first', slug: 'first-child', name: 'First child', parentId: 'tractor',
    sortOrder: 1, imageUrl: 'https://assets.test/child-cover.jpg',
  });
  assert.equal(api.getCategoryCards(catalog)[0].id, 'excavator');
  assert.equal(api.getCategoryCards(catalog)[1].imageUrl, 'https://assets.test/tractor-cover.jpg');
  const groups = api.getCategoryCollection(catalog, 'tractor').groups;
  assert.equal(groups[0].href, '/products?category=first-child');
  assert.equal(groups[0].imageUrl, 'https://assets.test/child-cover.jpg');
  assert.equal(groups[0].products.length, 0);
  catalog.products[0].sortOrder = 4;
  catalog.products[1].sortOrder = 1;
  assert.equal(api.getCategoryCollection(catalog, 'tractor-kubota').products[0].id, 'B2441');
});

test('model search and company/series filters work together', () => {
  const catalog = fixture();
  Object.assign(catalog.products[0], {
    brand: catalog.brands[0],
    series: { id: 'neo', name: 'Neo' },
    horsepower: '21 HP',
    variant: '4WD',
  });
  assert.equal(
    api.filterCatalogProducts(catalog.products, '  4wd ', 'brand1', 'Neo')
      .length,
    1,
  );
  assert.equal(api.filterCatalogProducts(catalog.products, '21 hp').length, 1);
  assert.equal(
    api.filterCatalogProducts(catalog.products, 'kubota', 'wrong-brand').length,
    0,
  );
  assert.equal(
    api.filterCatalogProducts(catalog.products, '', 'brand1', 'wrong-series')
      .length,
    0,
  );
});

test('offline or removed catalog data does not retain company cards or images', () => {
  const catalog = fixture();
  catalog.available = false;
  assert.equal(api.getCategoryCards(catalog).length, 0);
  assert.equal(api.getCategoryProducts(catalog, 'tractor').length, 0);
  assert.equal(api.getCategoryCollection(catalog, 'tractor'), null);
  assert.equal(api.getBrandCollection(catalog, 'tractor', 'kubota'), null);
  catalog.available = true;
  catalog.products = [];
  assert.equal(api.getCategoryCards(catalog)[0].imageUrl, null);
  assert.equal(
    api.getCategoryCollection(catalog, 'tractor').groups[0].products.length,
    0,
  );
});
