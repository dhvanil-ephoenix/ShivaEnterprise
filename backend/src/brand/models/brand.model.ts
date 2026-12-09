import { Field, Int, ObjectType } from '@nestjs/graphql';

import { CategoryOptionModel } from '../../category/models/category.model.js';

@ObjectType()
export class BrandModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  slug!: string;

  @Field()
  isPublished!: boolean;

  @Field(() => Boolean, { nullable: true })
  canSetPublication?: boolean;

  @Field(() => [CategoryOptionModel])
  categories!: CategoryOptionModel[];

  @Field(() => String, { nullable: true })
  sharedFromOrganization?: string | null;

  sharedFromOrganizationId?: string | null;

  /** Raw Cloudinary public ID — not exposed via GraphQL, used internally to resolve `logoUrl`. */
  logoKey?: string | null;

  /** Computed Cloudinary-served URL for `logoKey`, resolved in BrandResolver. */
  @Field(() => String, { nullable: true })
  logoUrl?: string | null;

  @Field(() => [SeriesModel])
  series!: SeriesModel[];
}

@ObjectType()
export class BrandConnection {
  @Field(() => [BrandModel])
  items!: BrandModel[];

  @Field(() => Int)
  totalCount!: number;
}

@ObjectType()
export class SeriesModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  brandId!: string;

  @Field(() => BrandModel)
  brand!: BrandModel;
}
