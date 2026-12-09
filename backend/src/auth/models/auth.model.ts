import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ActiveOrganizationModel {
  @Field()
  id!: string;

  @Field()
  name!: string;
}

@ObjectType()
export class AdminUserModel {
  @Field()
  id!: string;

  @Field()
  email!: string;

  @Field(() => ActiveOrganizationModel, { nullable: true })
  organization?: ActiveOrganizationModel | null;
}

@ObjectType()
export class AuthPayload {
  @Field(() => AdminUserModel)
  user!: AdminUserModel;
}
