import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { OrganizationService } from './organization.service.js';
import { OrganizationResolver } from './organization.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [OrganizationService, OrganizationResolver],
})
export class OrganizationModule {}
