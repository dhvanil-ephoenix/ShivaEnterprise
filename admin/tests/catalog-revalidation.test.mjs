import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { catalogMutationKeys, refreshAfterCatalogWrite } from '../src/lib/catalog-revalidation.ts';

function operation(query, operationName) {
  return JSON.stringify({ query, operationName });
}

test('only selected top-level catalog writes trigger a refresh', () => {
  const query = 'query Read { createCategory: me { id } } mutation Write { ...Saved } fragment Saved on Mutation { changed: updateCategory(input: {}) { id } }';
  assert.deepEqual(catalogMutationKeys(operation(query, 'Read')), []);
  assert.deepEqual(catalogMutationKeys(operation(query, 'Write')), ['changed']);
  assert.deepEqual(catalogMutationKeys(operation('mutation { logout }')), []);
});

test('a committed mutation waits for revalidation and keeps its original response', async (t) => {
  const url = 'https://website.test/api/revalidate-catalog';
  const secret = 'fixture-secret';
  const previous = [process.env.FRONTEND_REVALIDATE_URL, process.env.CATALOG_REVALIDATE_SECRET];
  process.env.FRONTEND_REVALIDATE_URL = url;
  process.env.CATALOG_REVALIDATE_SECRET = secret;
  t.after(() => {
    for (const [i, name] of ['FRONTEND_REVALIDATE_URL', 'CATALOG_REVALIDATE_SECRET'].entries()) {
      if (previous[i] === undefined) delete process.env[name];
      else process.env[name] = previous[i];
    }
    mock.restoreAll();
  });
  const callback = mock.method(globalThis, 'fetch', async (target, init) => {
    assert.equal(target, url);
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.authorization, 'Bearer ' + secret);
    return Response.json({ revalidated: true, available: true });
  });
  const write = operation('mutation { saved: updateCategory(input: {}) { id } }');
  const upstream = Response.json({ data: { saved: { id: 'test-category' } } });
  callback.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  assert.equal(await refreshAfterCatalogWrite(write, upstream), 'refreshed');
  assert.equal(callback.mock.callCount(), 2);
  assert.deepEqual(await upstream.json(), { data: { saved: { id: 'test-category' } } });

  assert.equal(await refreshAfterCatalogWrite(write, Response.json({ errors: [{message: 'Denied'}] })), undefined);
  assert.equal(callback.mock.callCount(), 2);
  const deletion = operation('mutation { deleteCategory(id: "test-category") }');
  assert.equal(await refreshAfterCatalogWrite(deletion, Response.json({ data: { deleteCategory: false } })), undefined);
  callback.mock.mockImplementation(async () => new Response(null, { status: 401 }));
  assert.equal(await refreshAfterCatalogWrite(deletion, Response.json({ data: { deleteCategory: true } })), 'failed');
  assert.equal(callback.mock.callCount(), 3);
});
