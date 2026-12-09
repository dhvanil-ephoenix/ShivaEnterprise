import { ConfigService } from '@nestjs/config';
import { Client, type Notification } from 'pg';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';
import {
  CATALOG_CACHE_CHANNEL,
  CatalogCacheInvalidationService,
} from './catalog-cache-invalidation.service.js';
import type { LoadedCatalog } from './catalog-cache.service.js';

function catalog(): LoadedCatalog {
  return {
    organizationId: 'org-a',
    snapshot: { available: true, categories: [], products: [], brands: [] },
  };
}

function fakeClient() {
  const handlers = new Map<string, ((event?: unknown) => void)[]>();
  const client = {
    on: vi.fn((event: string, handler: (value?: unknown) => void) => {
      handlers.set(event, [...(handlers.get(event) ?? []), handler]);
      return client;
    }),
    connect: vi.fn(async () => undefined),
    query: vi.fn(async () => ({ rows: [] })),
    end: vi.fn(async () => undefined),
    emit(event: string, value?: unknown) {
      for (const handler of handlers.get(event) ?? []) handler(value);
    },
  };
  return client;
}

describe('CatalogCacheInvalidationService', () => {
  let invalidation: CatalogCacheInvalidationService;
  let client: ReturnType<typeof fakeClient>;
  let cache: CatalogCacheService;
  let prisma: { $queryRaw: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    cache = new CatalogCacheService();
    client = fakeClient();
    prisma = { $queryRaw: vi.fn(async () => []) };
    const config = {
      get: vi.fn(() => undefined),
      getOrThrow: vi.fn(() => 'postgresql://test'),
    };
    invalidation = new CatalogCacheInvalidationService(
      cache,
      prisma as unknown as PrismaService,
      config as unknown as ConfigService,
      (() => client as unknown as Client),
    );
    await invalidation.onModuleInit();
  });

  afterEach(async () => {
    await invalidation.onModuleDestroy();
  });

  it('broadcasts successful local mutations through PostgreSQL', async () => {
    const load = vi.fn(async () => catalog());
    await cache.get('org-a', load);

    await cache.invalidateOrganization('org-a');
    await cache.get('org-a', load);

    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(2);
    expect(client.query).toHaveBeenCalledWith(`LISTEN ${CATALOG_CACHE_CHANNEL}`);
  });

  it('evicts on peer notifications without broadcasting them again', async () => {
    const load = vi.fn(async () => catalog());
    await cache.get('org-a', load);

    client.emit('notification', {
      channel: CATALOG_CACHE_CHANNEL,
      payload: 'org-a',
      processId: 1,
    } satisfies Notification);
    await cache.get('org-a', load);

    expect(load).toHaveBeenCalledTimes(2);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('clears local data if the notification listener disconnects', async () => {
    const load = vi.fn(async () => catalog());
    await cache.get('org-a', load);

    client.emit('end');
    await cache.get('org-a', load);

    expect(load).toHaveBeenCalledTimes(2);
    expect(client.end).toHaveBeenCalledTimes(1);
  });
});
