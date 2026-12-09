import { UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Response } from 'express';
import { OrganizationService } from './organization.service.js';
import { OrganizationModel } from './models/organization.model.js';
import {
  CreateOrganizationInput,
  RenameOrganizationInput,
  SwitchOrganizationInput,
} from './dto/organization.input.js';
import { AuthService } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';
import { setSessionCookie } from '../auth/session-cookie.util.js';

@Resolver(() => OrganizationModel)
export class OrganizationResolver {
  constructor(
    private readonly organizationService: OrganizationService,
    private readonly authService: AuthService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Query(() => [OrganizationModel])
  myOrganizations(@CurrentUser() currentUser: RequestUser) {
    return this.organizationService.findMine(currentUser.id);
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => OrganizationModel)
  async createOrganization(
    @CurrentUser() currentUser: RequestUser,
    @Args('input') input: CreateOrganizationInput,
    @Context('res') res: Response,
  ): Promise<OrganizationModel> {
    const organization = await this.organizationService.create(currentUser.id, input);
    const { token } = this.authService.issueSession(currentUser.id, currentUser.email, organization.id);
    setSessionCookie(res, token);
    return organization;
  }

  @UseGuards(JwtAuthGuard)
  @Mutation(() => OrganizationModel)
  async switchOrganization(
    @CurrentUser() currentUser: RequestUser,
    @Args('input') input: SwitchOrganizationInput,
    @Context('res') res: Response,
  ): Promise<OrganizationModel> {
    const organization = await this.organizationService.switchTo(
      currentUser.id,
      input.organizationId,
    );
    const { token } = this.authService.issueSession(currentUser.id, currentUser.email, organization.id);
    setSessionCookie(res, token);
    return organization;
  }

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => OrganizationModel)
  renameOrganization(
    @CurrentUser() currentUser: RequestUser,
    @Args('input') input: RenameOrganizationInput,
  ) {
    return this.organizationService.rename(currentUser.organizationId!, input);
  }
}
