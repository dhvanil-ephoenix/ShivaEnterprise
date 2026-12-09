import { Controller, Get, Query as HttpQuery, Header, UseGuards, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Args, Field, InputType, Int, Mutation, ObjectType, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard, type RequestUser } from '../auth/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { resolvePublicOrganizationSlug } from '../organization/public-organization.js';
import { StorageService, TESTIMONIAL_IMAGE_KEY } from '../storage/storage.service.js';
import { CatalogCacheInvalidationService } from '../catalog/catalog-cache-invalidation.service.js';

@ObjectType()
class Testimonial {
  @Field() id!: string;
  @Field() name!: string;
  @Field() location!: string;
  @Field() description!: string;
  @Field(() => Int) rating!: number;
  @Field(() => String, { nullable: true }) imageUrl?: string | null;
}

@InputType()
class TestimonialInput {
  @Field() @IsString() @IsNotEmpty() @MaxLength(120) name!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(160) location!: string;
  @Field() @IsString() @IsNotEmpty() @MaxLength(2000) description!: string;
  @Field(() => Int) @IsInt() @Min(1) @Max(5) rating!: number;
  @Field(() => String, { nullable: true }) @IsOptional() @Matches(TESTIMONIAL_IMAGE_KEY) imageKey?: string | null;
}

@Controller('api/testimonials')
export class TestimonialController {
  constructor(private readonly prisma: PrismaService, private readonly storage: StorageService) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  async list(@HttpQuery('org') orgSlug?: string) {
    const org = resolvePublicOrganizationSlug(orgSlug);
    const reviews = await this.prisma.testimonial.findMany({
      where: { organization: { slug: org } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, location: true, description: true, rating: true, imageKey: true },
    });
    return reviews.map(({ imageKey, ...review }) => ({
      ...review,
      imageUrl: imageKey ? this.storage.getServingUrl(imageKey) : null,
    }));
  }
}

@Resolver(() => Testimonial)
export class TestimonialResolver {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly cacheInvalidation: CatalogCacheInvalidationService,
  ) {}

  private async testimonialOrganizationId(user: RequestUser, forWebsite: boolean): Promise<string> {
    if (!forWebsite) {
      if (!user.organizationId) throw new ForbiddenException('No active organization');
      return user.organizationId;
    }

    const organization = await this.prisma.organization.findFirst({
      where: { slug: resolvePublicOrganizationSlug(), memberships: { some: { userId: user.id } } },
      select: { id: true },
    });
    if (!organization) throw new ForbiddenException('You do not have access to this website’s testimonials');
    return organization.id;
  }

  @ResolveField(() => String, { nullable: true })
  imageUrl(@Parent() review: { imageKey: string | null }) {
    return review.imageKey ? this.storage.getServingUrl(review.imageKey) : null;
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => [Testimonial])
  async testimonials(
    @CurrentUser() user: RequestUser,
    @Args('forWebsite', { type: () => Boolean, defaultValue: false }) forWebsite: boolean,
  ) {
    const organizationId = await this.testimonialOrganizationId(user, forWebsite);
    return this.prisma.testimonial.findMany({ where: { organizationId }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  }
  @UseGuards(JwtAuthGuard)
  @Mutation(() => Testimonial)
  async saveTestimonial(
    @CurrentUser() user: RequestUser,
    @Args('input') input: TestimonialInput,
    @Args('forWebsite', { type: () => Boolean, defaultValue: false }) forWebsite: boolean,
    @Args('id', { nullable: true }) id?: string,
  ) {
    const organizationId = await this.testimonialOrganizationId(user, forWebsite);
    const data = {
      name: input.name.trim(),
      location: input.location.trim(),
      description: input.description.trim(),
      rating: input.rating,
      imageKey: input.imageKey,
    };
    if (!data.name || !data.location || !data.description) throw new BadRequestException('All fields are required');
    if (!id) {
      const testimonial = await this.prisma.testimonial.create({ data: { ...data, organizationId } });
      this.cacheInvalidation.notifyFrontendContentChanged();
      return testimonial;
    }
    const result = await this.prisma.testimonial.updateMany({ where: { id, organizationId }, data });
    if (!result.count) throw new NotFoundException('Testimonial not found');
    const testimonial = await this.prisma.testimonial.findFirstOrThrow({ where: { id, organizationId } });
    this.cacheInvalidation.notifyFrontendContentChanged();
    return testimonial;
  }
  @UseGuards(JwtAuthGuard)
  @Mutation(() => Boolean)
  async deleteTestimonial(
    @CurrentUser() user: RequestUser,
    @Args('id') id: string,
    @Args('forWebsite', { type: () => Boolean, defaultValue: false }) forWebsite: boolean,
  ) {
    const organizationId = await this.testimonialOrganizationId(user, forWebsite);
    const result = await this.prisma.testimonial.deleteMany({ where: { id, organizationId } });
    if (!result.count) throw new NotFoundException('Testimonial not found');
    this.cacheInvalidation.notifyFrontendContentChanged();
    return true;
  }
}
