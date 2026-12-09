import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class OrganizationModel {
  @Field()
  id!: string;

  @Field()
  name!: string;

  @Field()
  slug!: string;
}
