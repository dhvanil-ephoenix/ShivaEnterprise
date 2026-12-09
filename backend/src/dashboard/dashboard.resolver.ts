import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { DashboardService } from './dashboard.service.js';
import { DashboardStats } from './models/dashboard-stats.model.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequireOrgGuard } from '../auth/require-org.guard.js';

@Resolver()
export class DashboardResolver {
  constructor(private readonly dashboardService: DashboardService) {}

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Query(() => DashboardStats)
  dashboardStats(@CurrentUser() currentUser: RequestUser) {
    return this.dashboardService.getStats(currentUser.organizationId!);
  }
}
