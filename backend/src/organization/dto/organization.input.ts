import { Field, InputType } from '@nestjs/graphql';
import { IsNotEmpty, IsString } from 'class-validator';

@InputType()
export class CreateOrganizationInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  name!: string;
}

@InputType()
export class RenameOrganizationInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  name!: string;
}

@InputType()
export class SwitchOrganizationInput {
  @Field()
  @IsNotEmpty()
  @IsString()
  organizationId!: string;
}
