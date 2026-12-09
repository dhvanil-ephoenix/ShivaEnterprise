import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PublicCategoryModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  slug!: string;

  @Field(() => String, { nullable: true })
  description?: string | null;

  @Field(() => String, { nullable: true })
  parentId?: string | null;

  @Field(() => Int)
  sortOrder!: number;

  @Field(() => Int)
  productCount!: number;

  @Field(() => String, { nullable: true })
  imageUrl?: string | null;
}

@ObjectType()
export class PublicProductImageModel {
  @Field()
  id!: string;

  @Field()
  url!: string;

  @Field()
  key!: string;

  @Field(() => Int)
  sortOrder!: number;
}

@ObjectType()
export class PublicSpecFieldModel {
  @Field()
  key!: string;

  @Field()
  value!: string;
}

@ObjectType()
export class PublicSpecSectionModel {
  @Field()
  name!: string;

  @Field(() => [PublicSpecFieldModel])
  fields!: PublicSpecFieldModel[];
}

@ObjectType()
export class PublicTaxonomyRefModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field({ nullable: true })
  slug?: string;
}

@ObjectType()
export class PublicProductModel {
  @Field()
  id!: string;

  @Field()
  title!: string;

  @Field()
  slug!: string;

  @Field(() => [String], { nullable: true })
  previousSlugs?: string[];

  @Field()
  isHot!: boolean;

  @Field(() => Int)
  sortOrder!: number;

  @Field(() => String, { nullable: true })
  horsepower?: string | null;

  @Field(() => String, { nullable: true })
  variant?: string | null;

  @Field(() => [String])
  colours!: string[];

  @Field(() => PublicTaxonomyRefModel, { nullable: true })
  series?: PublicTaxonomyRefModel | null;

  @Field(() => String, { nullable: true })
  specPdfUrl?: string | null;

  @Field(() => String, { nullable: true })
  descriptionIntro?: string | null;

  @Field(() => PublicTaxonomyRefModel, { nullable: true })
  category?: PublicTaxonomyRefModel | null;

  @Field(() => PublicTaxonomyRefModel, { nullable: true })
  brand?: PublicTaxonomyRefModel | null;

  @Field(() => [PublicProductImageModel])
  images!: PublicProductImageModel[];

  @Field(() => [PublicSpecSectionModel])
  specSections!: PublicSpecSectionModel[];
}

@ObjectType()
export class PublicBrandModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  slug!: string;

  @Field(() => String, { nullable: true })
  logoUrl?: string | null;
}

@ObjectType()
export class PublicCatalogModel {
  @Field()
  available!: boolean;

  @Field(() => [PublicCategoryModel])
  categories!: PublicCategoryModel[];

  @Field(() => [PublicProductModel])
  products!: PublicProductModel[];

  @Field(() => [PublicBrandModel])
  brands!: PublicBrandModel[];
}
