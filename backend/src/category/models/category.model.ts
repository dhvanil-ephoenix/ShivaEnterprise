import { Field, Int, ObjectType } from '@nestjs/graphql';
import { OrganizationModel } from '../../organization/models/organization.model.js';

@ObjectType()
export class CategoryModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  slug!: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => Int)
  sortOrder!: number;

  @Field()
  isPublished!: boolean;

  @Field(() => String, { nullable: true })
  imageUrl?: string | null;

  @Field(() => Int)
  productCount!: number;
}

@ObjectType()
export class CategoryConnection {
  @Field(() => [CategoryModel])
  items!: CategoryModel[];

  @Field(() => Int)
  totalCount!: number;
}

@ObjectType()
export class CategoryOptionModel {
  @Field()
  id!: string;

  @Field()
  name!: string;
}

@ObjectType()
export class CategorySharingOptionsModel {
  @Field()
  available!: boolean;

  @Field(() => [OrganizationModel])
  organizations!: OrganizationModel[];

  @Field(() => [String])
  selectedOrganizationIds!: string[];

  @Field()
  canManageSharing!: boolean;

  @Field(() => OrganizationModel, { nullable: true })
  sharedFromOrganization?: OrganizationModel | null;
}

@ObjectType()
export class CategoryDeletionProduct {
  @Field()
  id!: string;

  @Field()
  title!: string;

  @Field()
  categoryId!: string;
}

@ObjectType()
export class CategoryDeletionPreview {
  @Field()
  token!: string;

  @Field(() => CategoryOptionModel)
  category!: CategoryOptionModel;

  @Field(() => [CategoryDeletionProduct])
  products!: CategoryDeletionProduct[];
}
