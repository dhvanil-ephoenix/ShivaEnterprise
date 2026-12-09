import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DashboardService } from './dashboard.service.js';
import { DashboardResolver } from './dashboard.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [DashboardService, DashboardResolver],
})
export class DashboardModule {}
