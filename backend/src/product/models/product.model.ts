import { Field, Int, ObjectType } from '@nestjs/graphql';
import { CategoryModel } from '../../category/models/category.model.js';
import { BrandModel } from '../../brand/models/brand.model.js';
import { SeriesModel } from '../../series/models/series.model.js';

@ObjectType()
export class MediaModel {
  @Field()
  id!: string;

  /** Computed Cloudinary-served URL (from `key`) or the raw legacy URL (from `externalUrl`). */
  @Field()
  url!: string;

  @Field(() => String, { nullable: true })
  key?: string | null;

  /** Raw legacy image URL — only set for images that predate Cloudinary uploads. */
  @Field(() => String, { nullable: true })
  externalUrl?: string | null;

  @Field(() => Int)
  sortOrder!: number;
}

@ObjectType()
export class SpecFieldModel {
  @Field()
  id!: string;

  @Field()
  key!: string;

  @Field()
  value!: string;

  @Field(() => Int)
  sortOrder!: number;
}

@ObjectType()
export class SpecSectionModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field(() => Int)
  sortOrder!: number;

  @Field(() => [SpecFieldModel])
  fields!: SpecFieldModel[];
}

@ObjectType()
export class ProductModel {
  @Field()
  id!: string;

  @Field()
  title!: string;

  @Field()
  slug!: string;

  @Field()
  categoryId!: string;

  @Field(() => CategoryModel)
  category!: CategoryModel;

  @Field(() => String, { nullable: true })
  sharedFromOrganization?: string | null;

  @Field(() => Boolean, { nullable: true })
  canSetPublication?: boolean;

  @Field(() => String, { nullable: true })
  brandId?: string | null;

  @Field(() => BrandModel, { nullable: true })
  brand?: BrandModel | null;

  @Field(() => String, { nullable: true })
  seriesId?: string | null;

  @Field(() => SeriesModel, { nullable: true })
  series?: SeriesModel | null;

  @Field(() => String, { nullable: true })
  variant?: string | null;

  @Field(() => String, { nullable: true })
  horsepower?: string | null;

  @Field(() => [String])
  colours!: string[];

  @Field(() => String, { nullable: true })
  descriptionIntro?: string | null;

  /** Raw Cloudinary public ID — not exposed via GraphQL, used internally to resolve `specPdfUrl`. */
  specPdfKey?: string | null;

  /** Computed Cloudinary-served URL for `specPdfKey`, resolved in ProductResolver. */
  @Field(() => String, { nullable: true })
  specPdfUrl?: string | null;

  @Field()
  isPublished!: boolean;

  @Field()
  isHot!: boolean;

  @Field(() => Int)
  sortOrder!: number;

  @Field(() => [MediaModel])
  images!: MediaModel[];

  @Field(() => [SpecSectionModel])
  specSections!: SpecSectionModel[];

  @Field()
  createdAt!: Date;
}

@ObjectType()
export class ProductConnection {
  @Field(() => [ProductModel])
  items!: ProductModel[];

  @Field(() => Int)
  totalCount!: number;
}
