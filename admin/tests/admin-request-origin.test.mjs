import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isSameOriginAdminRequest } from '../src/lib/admin-request-origin.ts';

const internalUrl = new URL('http://localhost:3000/api/graphql');

test('accepts the browser host even when Next normalized the request URL', () => {
  assert.equal(isSameOriginAdminRequest(new Headers({
    host: '127.0.0.1:3000',
    origin: 'http://127.0.0.1:3000',
    'sec-fetch-site': 'same-origin',
  }), internalUrl), true);
  assert.equal(isSameOriginAdminRequest(new Headers({
    host: 'admin.example.test',
    origin: 'https://admin.example.test',
  }), new URL('https://localhost:3000/api/graphql')), true);
});

test('requires the browser scheme, host and port to match', () => {
  for (const origin of ['https://127.0.0.1:3000', 'http://localhost:3000', 'http://127.0.0.1:3002', 'null']) {
    assert.equal(isSameOriginAdminRequest(new Headers({ host: '127.0.0.1:3000', origin }), internalUrl), false);
  }
  assert.equal(isSameOriginAdminRequest(new Headers({
    host: '127.0.0.1:3000', 'sec-fetch-site': 'cross-site',
  }), internalUrl), false);
});
