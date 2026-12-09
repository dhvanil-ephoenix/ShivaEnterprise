import { Field, Int, ObjectType } from '@nestjs/graphql';
import { ProductModel } from '../../product/models/product.model.js';

@ObjectType()
export class CategoryProductCount {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field(() => Int)
  count!: number;
}

@ObjectType()
export class MonthlyProductCount {
  @Field()
  month!: string;

  @Field(() => Int)
  count!: number;
}

@ObjectType()
export class DashboardStats {
  @Field(() => Int)
  totalProducts!: number;

  @Field(() => Int)
  totalBrands!: number;

  @Field(() => Int)
  totalCategories!: number;

  @Field(() => Int)
  totalSeries!: number;

  @Field(() => Int)
  productsMissingImages!: number;

  @Field(() => [CategoryProductCount])
  productsByCategory!: CategoryProductCount[];

  @Field(() => [MonthlyProductCount])
  productsAddedByMonth!: MonthlyProductCount[];

  @Field(() => [ProductModel])
  recentProducts!: ProductModel[];
}
