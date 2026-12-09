const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = require('./helpers/load-typescript.cjs');

test('image policy accepts configured HTTPS hosts and rejects private/deceptive targets', () => {
  const { isAllowedImageUrl } = load('src/config/media.ts');
  assert.equal(isAllowedImageUrl('https://res.cloudinary.com/cloud/image/upload/photo.png'), true);
  for (const url of [
    'http://127.0.0.1:5432/', 'http://res.cloudinary.com/photo.jpg',
    'https://res.cloudinary.com.evil.test/photo.jpg', 'https://res.cloudinary.com@127.0.0.1/photo.jpg',
    'https://res.cloudinary.com:8443/photo.jpg', 'file:///etc/passwd', 'not a URL',
  ]) assert.equal(isAllowedImageUrl(url), false, url);
});

test('transparent product transforms use the shared Cloudinary host and bounded width', () => {
  const { getTransparentProductImageUrl } = load('src/shared/utils/product-image.ts');
  const cloudinaryUrl = 'https://res.cloudinary.com/demo/image/upload/tractor.jpg';
  const transformed = getTransparentProductImageUrl(cloudinaryUrl, {
    forceBackgroundRemoval: true,
    width: 5000,
  });
  assert.equal(
    new URL(transformed).pathname,
    '/demo/image/upload/e_bgremoval:white/c_limit,w_1600/q_85/f_png/tractor.jpg',
  );
  const otherHost = 'https://images.unsplash.com/tractor.jpg';
  assert.equal(
    getTransparentProductImageUrl(otherHost, { forceBackgroundRemoval: true }),
    otherHost,
  );
});

test('proxy blocks disallowed URLs and redirects before fetching another host', async () => {
  const calls = [];
  const { GET } = load('src/app/api/image-proxy/route.ts', {
    globals: { fetch: async (url) => {
      calls.push(url);
      return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/private' } });
    } },
  });
  const request = (url) => ({ url: `http://website.test/api/image-proxy?url=${encodeURIComponent(url)}` });
  assert.equal((await GET(request('http://127.0.0.1/private'))).status, 400);
  assert.equal(calls.length, 0);
  assert.equal((await GET(request('https://res.cloudinary.com/photo.jpg'))).status, 400);
  assert.equal(calls.length, 1);
});

test('image proxy rejects oversized image bodies before buffering them', async () => {
  const { GET } = load('src/app/api/image-proxy/route.ts', {
    globals: {
      fetch: async () => new Response(new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(10 * 1024 * 1024 + 1));
          controller.close();
        },
      }), { headers: { 'content-type': 'image/png' } }),
    },
  });
  const response = await GET({ url: 'https://website.test/api/image-proxy?url=https%3A%2F%2Fres.cloudinary.com%2Fphoto.png' });
  assert.equal(response.status, 413);
  assert.equal(await response.text(), 'Image is too large');
});

test('homepage categories retain only saved names and media, including an empty catalog', () => {
  const { toCategoryItems } = load('src/features/home/lib/category-items.ts');
  assert.equal(toCategoryItems([]).length, 0);
  const categories = toCategoryItems([
    { id: '1', name: 'New admin category', slug: 'new-category', imageUrl: null },
    { id: '2', name: 'Tractors', slug: 'tractor', imageUrl: 'https://assets.test/saved.jpg' },
  ]);
  assert.equal(categories[0].name, 'New admin category');
  assert.equal(categories[0].imageUrl, null);
  assert.equal(categories[1].imageUrl, 'https://assets.test/saved.jpg');
});
