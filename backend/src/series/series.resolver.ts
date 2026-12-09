import { UseGuards } from '@nestjs/common';
import {
  Args,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { SeriesService } from './series.service.js';
import { SeriesModel } from './models/series.model.js';
import { CreateSeriesInput, UpdateSeriesInput } from './dto/series.input.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';

@Resolver(() => SeriesModel)
export class SeriesResolver {
  constructor(private readonly seriesService: SeriesService) {}

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => [SeriesModel])
  series(@CurrentUser() currentUser: RequestUser, @Args('brandId') brandId: string) {
    return this.seriesService.findByBrand(currentUser.organizationId!, brandId);
  }

  @ResolveField()
  brand(@CurrentUser() currentUser: RequestUser, @Parent() series: SeriesModel) {
    return this.seriesService.findBrand(currentUser.organizationId!, series.brandId);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => SeriesModel)
  createSeries(@CurrentUser() currentUser: RequestUser, @Args('input') input: CreateSeriesInput) {
    return this.seriesService.create(currentUser.organizationId!, input);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => SeriesModel)
  updateSeries(@CurrentUser() currentUser: RequestUser, @Args('input') input: UpdateSeriesInput) {
    return this.seriesService.update(currentUser.organizationId!, input);
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => Boolean)
  deleteSeries(@CurrentUser() currentUser: RequestUser, @Args('id') id: string) {
    return this.seriesService.delete(currentUser.organizationId!, id);
  }
}
