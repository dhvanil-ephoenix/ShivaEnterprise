import { Args, Query, Resolver } from '@nestjs/graphql';
import { resolvePublicOrganizationSlug } from '../organization/public-organization.js';
import { CatalogService } from './catalog.service.js';
import { PublicCatalogModel } from './models/catalog.model.js';

@Resolver(() => PublicCatalogModel)
export class CatalogResolver {
  constructor(private readonly catalogService: CatalogService) {}

  @Query(() => PublicCatalogModel)
  publicCatalog(
    @Args('orgSlug', { type: () => String, nullable: true }) orgSlug?: string | null,
  ) {
    return this.catalogService.getCatalog(resolvePublicOrganizationSlug(orgSlug));
  }
}
