import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CategoryService } from './category.service.js';
import { CategoryResolver } from './category.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [CategoryService, CategoryResolver],
})
export class CategoryModule {}
