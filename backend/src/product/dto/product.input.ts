import { Field, InputType, Int } from '@nestjs/graphql';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class SpecFieldInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  key!: string;

  @Field()
  @IsString()
  value!: string;
}

@InputType()
export class ProductImageInput {
  /** Cloudinary public ID for a newly/previously uploaded image. Exactly one of key/externalUrl must be set. */
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  key?: string;

  /** Legacy externally-hosted image URL — only set for images that predate Cloudinary uploads. */
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  externalUrl?: string;
}

@InputType()
export class SpecSectionInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  name!: string;

  @Field(() => [SpecFieldInput])
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecFieldInput)
  fields!: SpecFieldInput[];
}

@InputType()
export class CreateProductInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  title!: string;

  @Field()
  @IsNotEmpty()
  @IsString()
  categoryId!: string;

  @Field()
  @IsNotEmpty()
  @IsString()
  brandId!: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  seriesId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  variant?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  horsepower?: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  colours?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  descriptionIntro?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  specPdfKey?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @Field(() => [ProductImageInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ProductImageInput)
  images?: ProductImageInput[];

  @Field(() => [SpecSectionInput], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpecSectionInput)
  specSections?: SpecSectionInput[];
}

@InputType()
export class UpdateProductInput extends CreateProductInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  id!: string;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  keepImages?: boolean;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  keepSpecifications?: boolean;
}

@InputType()
export class ProductFilterInput {
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  includeSpecifications?: boolean;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  includeShared?: boolean;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  isHot?: boolean;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  categoryId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  brandId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  seriesId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  search?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(0)
  skip?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  @Min(1)
  take?: number;
}
