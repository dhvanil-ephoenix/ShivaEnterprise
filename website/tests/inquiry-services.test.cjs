const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-typescript.cjs');

test('inquiry email escapes every customer-controlled HTML value', () => {
  const { renderInquiryEmail } = load('src/lib/server/inquiry-email.ts', {
    mocks: { 'server-only': {}, nodemailer: {} },
  });
  const email = renderInquiryEmail({
    name: '<script>alert(1)</script>', contact: 'a&b@example.test',
    product: 'Tractor "A"', message: '<img src=x onerror=alert(1)>',
  });
  assert.ok(!email.html.includes('<script>'));
  assert.ok(!email.html.includes('<img'));
  assert.ok(email.html.includes('&lt;script&gt;'));
  assert.ok(email.html.includes('a&amp;b@example.test'));
  assert.ok(email.text.includes('<script>alert(1)</script>'));
});

test('request limits expire after the configured window', () => {
  let now = 1000;
  class TestDate extends Date { static now() { return now; } }
  const guards = load('src/lib/server/inquiry-guards.ts', {
    mocks: { 'server-only': {} }, globals: { Date: TestDate },
  });
  for (let i = 0; i < 5; i += 1) assert.equal(guards.checkRateLimit('client'), true);
  assert.equal(guards.checkRateLimit('client'), false);
  now += 10 * 60 * 1000;
  assert.equal(guards.checkRateLimit('client'), true);
});

test('capacity eviction does not reset active rate limits', () => {
  const guards = load('src/lib/server/inquiry-guards.ts', { mocks: { 'server-only': {} } });

  for (let i = 0; i < 5; i += 1) assert.equal(guards.checkRateLimit('limited-client'), true);
  assert.equal(guards.checkRateLimit('limited-client'), false);
  for (let i = 0; i < 9999; i += 1) assert.equal(guards.checkRateLimit(`client-${i}`), true);
  assert.equal(guards.checkRateLimit('limited-client'), false);
  assert.equal(guards.checkRateLimit('new-client-at-capacity'), false);

});

test('retired inquiry API returns Gone for both methods and points callers to the contact form', async () => {
  const { GET, POST } = load('src/app/api/inquiries/route.ts');
  for (const handler of [GET, POST]) {
    const response = handler();
    assert.equal(response.status, 410);
    assert.equal((await response.json()).contactUrl, '/contact#contact-form');
  }
});
