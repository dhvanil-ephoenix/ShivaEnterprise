import { Controller, Get, Header, NotFoundException, Query, Sse } from '@nestjs/common';
import { map, merge, timer } from 'rxjs';
import { resolvePublicOrganizationSlug } from '../organization/public-organization.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';
import { CatalogService } from './catalog.service.js';

@Controller('api/catalog')
export class CatalogController {
  constructor(
    private readonly catalogService: CatalogService,
    private readonly prisma: PrismaService,
    private readonly cache: CatalogCacheService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  async getCatalog(@Query('org') orgSlug?: string) {
    return this.catalogService.getCatalog(resolvePublicOrganizationSlug(orgSlug));
  }

  @Sse('events')
  async streamCatalogChanges(@Query('org') orgSlug?: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { slug: resolvePublicOrganizationSlug(orgSlug) },
      select: { id: true },
    });
    if (!organization) throw new NotFoundException('Catalog not found');

    return merge(
      this.cache.watch(organization.id).pipe(map(() => ({ type: 'catalog-change', data: {} }))),
      timer(0, 20_000).pipe(map(() => ({ type: 'heartbeat', data: {} }))),
    );
  }
}
