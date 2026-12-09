import 'dotenv/config';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../dist/app.module.js';
import { PrismaService } from '../dist/prisma/prisma.service.js';
import { CatalogService } from '../dist/catalog/catalog.service.js';
import { CatalogCacheService } from '../dist/catalog/catalog-cache.service.js';
import { resolvePublicOrganizationSlug } from '../dist/organization/public-organization.js';

// Read-only smoke check of the compiled application against the configured DB.
// Admin mutation behavior is tested separately with isolated mocks in test:e2e.
const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
try {
  const prisma = app.get(PrismaService);
  const catalog = app.get(CatalogService);
  const cache = app.get(CatalogCacheService);
  const slug = resolvePublicOrganizationSlug();
  const calls = { organization: 0, category: 0, product: 0, brand: 0 };
  for (const [model, method] of [
    ['organization', 'findUnique'], ['category', 'findMany'],
    ['product', 'findMany'], ['brand', 'findMany'],
  ]) {
    const delegate = prisma[model];
    const original = delegate[method].bind(delegate);
    delegate[method] = (...args) => { calls[model]++; return original(...args); };
  }
  const first = await catalog.getCatalog(slug);
  assert.equal(first.available, true, 'Configured catalog must be available');
  const coldCalls = { ...calls };
  const refreshes = await Promise.all(Array.from({ length: 50 }, () => catalog.getCatalog(slug)));
  assert.deepEqual(calls, coldCalls, 'Warm refreshes must not query catalog delegates');
  for (const result of refreshes) assert.deepEqual(result, first);

  const org = await prisma.organization.findUnique({ where: { slug } });
  const beforeInvalidation = { ...calls };
  cache.invalidateOrganization(org.id);
  const reloaded = await catalog.getCatalog(slug);
  assert.deepEqual(reloaded, first, 'In-memory invalidation must preserve saved catalog content');
  for (const key of Object.keys(calls)) assert.equal(calls[key], beforeInvalidation[key] + 1);
  console.log(JSON.stringify({
    products: first.products.length, categories: first.categories.length,
    brands: first.brands.length, productImages: first.products.reduce((sum, p) => sum + p.images.length, 0),
    contentHash: createHash('sha256').update(JSON.stringify(first)).digest('hex'),
    coldDelegateCalls: coldCalls, warmRequests: refreshes.length, warmDelegateCalls: 0,
    invalidationReload: 'passed',
  }, null, 2));
} finally {
  await app.close();
}
