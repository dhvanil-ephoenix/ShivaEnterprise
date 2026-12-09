import { UseGuards } from '@nestjs/common';
import {
  Args,
  Int,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { ProductService } from './product.service.js';
import {
  MediaModel,
  ProductConnection,
  ProductModel,
} from './models/product.model.js';
import {
  CreateProductInput,
  ProductFilterInput,
  UpdateProductInput,
} from './dto/product.input.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';
import { StorageService } from '../storage/storage.service.js';

@Resolver(() => ProductModel)
export class ProductResolver {
  constructor(
    private readonly productService: ProductService,
    private readonly storageService: StorageService,
  ) {}

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setProductOrder(@CurrentUser() user: RequestUser, @Args('id') id: string, @Args('order', { type: () => Int }) order: number) {
    return this.productService.setOrder(user.organizationId!, id, order);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setProductPublication(@CurrentUser() user: RequestUser, @Args('id') id: string, @Args('live') live: boolean) {
    return this.productService.setPublication(user.organizationId!, id, live, user.id);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setProductHot(
    @CurrentUser() user: RequestUser,
    @Args('id') id: string,
    @Args('hot') hot: boolean,
    @Args('replaceId', { type: () => String, nullable: true }) replaceId?: string | null,
  ) {
    return this.productService.setHot(user.organizationId!, id, hot, replaceId);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => ProductConnection)
  products(
    @CurrentUser() currentUser: RequestUser,
    @Args('filter', { nullable: true }) filter?: ProductFilterInput,
  ) {
    return this.productService.findMany(currentUser.organizationId!, filter ?? {}, currentUser.id);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => ProductModel, { nullable: true })
  product(
    @CurrentUser() currentUser: RequestUser,
    @Args('id') id: string,
    @Args('includeShared', { type: () => Boolean, defaultValue: false }) includeShared: boolean,
  ) {
    return includeShared
      ? this.productService.findSharedOne(currentUser.organizationId!, id, currentUser.id)
      : this.productService.findOne(currentUser.organizationId!, id);
  }

  @ResolveField(() => String, { nullable: true })
  specPdfUrl(@Parent() product: ProductModel) {
    return product.specPdfKey
      ? this.storageService.getServingUrl(product.specPdfKey)
      : null;
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => ProductModel)
  createProduct(@CurrentUser() currentUser: RequestUser, @Args('input') input: CreateProductInput) {
    return this.productService.create(currentUser.organizationId!, input);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => ProductModel)
  updateProduct(@CurrentUser() currentUser: RequestUser, @Args('input') input: UpdateProductInput) {
    return this.productService.update(currentUser.organizationId!, input);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  deleteProduct(@CurrentUser() currentUser: RequestUser, @Args('id') id: string) {
    return this.productService.delete(currentUser.organizationId!, id);
  }
}

@Resolver(() => MediaModel)
export class MediaResolver {
  constructor(private readonly storageService: StorageService) {}

  @ResolveField(() => String)
  url(@Parent() media: MediaModel) {
    return media.externalUrl ?? this.storageService.getServingUrl(media.key!);
  }
}
