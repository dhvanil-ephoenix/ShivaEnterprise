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
import { CategoryService } from './category.service.js';
import {
  CategoryConnection,
  CategoryDeletionPreview,
  CategoryModel,
  CategoryOptionModel,
  CategorySharingOptionsModel,
} from './models/category.model.js';
import {
  CategoryFilterInput,
  CreateCategoryInput,
  ReorderCategoriesInput,
  UpdateCategoryInput,
} from './dto/category.input.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';
import { StorageService } from '../storage/storage.service.js';

@Resolver(() => CategoryModel)
export class CategoryResolver {
  constructor(
    private readonly categoryService: CategoryService,
    private readonly storageService: StorageService,
  ) {}

  @ResolveField(() => String, { nullable: true })
  imageUrl(@Parent() category: { imageKey?: string | null }) {
    return category.imageKey
      ? this.storageService.getServingUrl(category.imageKey)
      : null;
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setCategoryOrder(
    @CurrentUser() user: RequestUser,
    @Args('id') id: string,
    @Args('order', { type: () => Int }) order: number,
  ) {
    return this.categoryService.setOrder(user.organizationId!, id, order);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  moveCategory(
    @CurrentUser() user: RequestUser,
    @Args('earlierId') earlierId: string,
    @Args('laterId') laterId: string,
  ) {
    return this.categoryService.moveCategory(
      user.organizationId!,
      earlierId,
      laterId,
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  setCategoryPublication(
    @CurrentUser() user: RequestUser,
    @Args('id') id: string,
    @Args('live') live: boolean,
  ) {
    return this.categoryService.setPublication(user.organizationId!, id, live);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => [CategoryOptionModel])
  categoryOptions(@CurrentUser() currentUser: RequestUser) {
    return this.categoryService.findOptions(currentUser.organizationId!);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => CategorySharingOptionsModel)
  categorySharingOptions(
    @CurrentUser() currentUser: RequestUser,
    @Args('categoryId', { type: () => String, nullable: true })
    categoryId?: string,
  ) {
    return this.categoryService.findSharingOptions(
      currentUser.id,
      currentUser.organizationId!,
      categoryId,
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => CategoryConnection)
  categoryList(
    @CurrentUser() currentUser: RequestUser,
    @Args('filter', { nullable: true }) filter?: CategoryFilterInput,
  ) {
    return this.categoryService.findMany(
      currentUser.organizationId!,
      filter ?? {},
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => CategoryModel, { nullable: true })
  category(@CurrentUser() currentUser: RequestUser, @Args('id') id: string) {
    return this.categoryService.findOne(currentUser.organizationId!, id);
  }

  @ResolveField(() => Number)
  productCount(
    @CurrentUser() currentUser: RequestUser,
    @Parent() category: CategoryModel,
  ) {
    return this.categoryService.countProducts(
      currentUser.organizationId!,
      category.id,
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => CategoryModel)
  createCategory(
    @CurrentUser() currentUser: RequestUser,
    @Args('input') input: CreateCategoryInput,
  ) {
    return this.categoryService.create(
      currentUser.organizationId!,
      input,
      currentUser.id,
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => CategoryModel)
  updateCategory(
    @CurrentUser() currentUser: RequestUser,
    @Args('input') input: UpdateCategoryInput,
  ) {
    return this.categoryService.update(
      currentUser.organizationId!,
      input,
      currentUser.id,
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => CategoryDeletionPreview)
  categoryDeletionPreview(
    @CurrentUser() user: RequestUser,
    @Args('id') id: string,
  ) {
    return this.categoryService.previewDeletion(user.organizationId!, id);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  deleteCategory(
    @CurrentUser() currentUser: RequestUser,
    @Args('id') id: string,
    @Args('previewToken', { type: () => String, nullable: true })
    previewToken?: string,
  ) {
    return this.categoryService.delete(
      currentUser.organizationId!,
      id,
      previewToken,
    );
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  reorderCategories(
    @CurrentUser() currentUser: RequestUser,
    @Args('input') input: ReorderCategoriesInput,
  ) {
    return this.categoryService.reorder(currentUser.organizationId!, input);
  }
}
