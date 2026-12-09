import { UseGuards } from '@nestjs/common';
import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { BrandService } from './brand.service.js';
import { CategoryOptionModel } from '../category/models/category.model.js';
import { BrandConnection, BrandModel } from './models/brand.model.js';
import { BrandFilterInput, CreateBrandInput, UpdateBrandInput } from './dto/brand.input.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';
import { StorageService } from '../storage/storage.service.js';

@Resolver(() => BrandModel)
export class BrandResolver {
  constructor(
    private readonly brandService: BrandService,
    private readonly storageService: StorageService,
  ) {}

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => [BrandModel])
  brands(@CurrentUser() currentUser: RequestUser) {
    return this.brandService.findAll(currentUser.organizationId!, true, currentUser.id);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => BrandConnection)
  brandList(
    @CurrentUser() currentUser: RequestUser,
    @Args('filter', { nullable: true }) filter?: BrandFilterInput,
  ) {
    return this.brandService.findMany(currentUser.organizationId!, filter ?? {}, currentUser.id);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => BrandModel, { nullable: true })
  brand(@CurrentUser() currentUser: RequestUser, @Args('id') id: string) {
    return this.brandService.findOne(currentUser.organizationId!, id);
  }

  @ResolveField(() => [CategoryOptionModel])
  async categories(@CurrentUser() user: RequestUser, @Parent() brand: BrandModel) {
    return brand.categories ?? (await this.brandService.findOne(user.organizationId!, brand.id))?.categories ?? [];
  }

  @ResolveField()
  series(@CurrentUser() currentUser: RequestUser, @Parent() brand: BrandModel) {
    return this.brandService.findSeries(
      brand.sharedFromOrganizationId ?? currentUser.organizationId!,
      brand.id,
    );
  }

  @ResolveField(() => String, { nullable: true })
  logoUrl(@Parent() brand: BrandModel) {
    return brand.logoKey
      ? this.storageService.getServingUrl(brand.logoKey)
      : null;
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setBrandPublication(@CurrentUser() user: RequestUser, @Args('id') id: string, @Args('live') live: boolean) {
    return this.brandService.setPublication(user.organizationId!, id, live, user.id);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => BrandModel)
  createBrand(@CurrentUser() currentUser: RequestUser, @Args('input') input: CreateBrandInput) {
    return this.brandService.create(currentUser.organizationId!, input);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => BrandModel)
  updateBrand(@CurrentUser() currentUser: RequestUser, @Args('input') input: UpdateBrandInput) {
    return this.brandService.update(currentUser.organizationId!, input);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  deleteBrand(@CurrentUser() currentUser: RequestUser, @Args('id') id: string) {
    return this.brandService.delete(currentUser.organizationId!, id);
  }
}
