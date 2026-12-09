const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-typescript.cjs');

const { contactInquiryHref, inquiryParams } = load('src/shared/utils/contact-inquiry.ts');

test('contact inquiry URL opens the form and preserves selected product context', () => {
  const href = contactInquiryHref({
    product: '  Kubota MX-55  ',
    category: '  Tractors & Implements  ',
  });
  const url = new URL(href, 'https://example.test');

  assert.equal(url.pathname, '/contact');
  assert.equal(url.search, '');
  assert.ok(url.hash.startsWith('#contact-form?'));
  const params = inquiryParams(url.search, url.hash);
  assert.equal(params.get('product'), 'Kubota MX-55');
  assert.equal(params.get('category'), 'Tractors & Implements');
  assert.equal(inquiryParams('?product=Legacy+model', '#contact-form').get('product'), 'Legacy model');
});

test('contact inquiry URL still opens the same form without a product selection', () => {
  assert.equal(contactInquiryHref(), '/contact#contact-form');
  assert.equal(contactInquiryHref({ product: '   ', category: '' }), '/contact#contact-form');
});
