import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BrandService } from './brand.service.js';
import { BrandResolver } from './brand.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [BrandService, BrandResolver],
})
export class BrandModule {}
