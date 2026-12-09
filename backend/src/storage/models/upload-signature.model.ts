import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class UploadSignature {
  @Field(() => Int)
  timestamp!: number;

  @Field()
  folder!: string;

  @Field(() => String, { nullable: true })
  publicId?: string;

  @Field()
  signature!: string;

  @Field()
  apiKey!: string;

  @Field()
  cloudName!: string;
}
