import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CatalogCacheService } from './catalog-cache.service.js';
import {
  CATALOG_PG_CLIENT_FACTORY,
  CatalogCacheInvalidationService,
  createPgListener,
} from './catalog-cache-invalidation.service.js';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [
    CatalogCacheService,
    CatalogCacheInvalidationService,
    { provide: CATALOG_PG_CLIENT_FACTORY, useValue: createPgListener },
  ],
  exports: [CatalogCacheService, CatalogCacheInvalidationService],
})
export class CatalogCacheModule {}
