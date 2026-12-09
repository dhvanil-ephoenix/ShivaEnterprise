import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BlogPublicController, BlogResolver, BlogTopicResolver } from './blog.resolver.js';
import { BlogService } from './blog.service.js';
import { CatalogCacheModule } from '../catalog/catalog-cache.module.js';

@Module({
  imports: [AuthModule, CatalogCacheModule],
  providers: [BlogService, BlogResolver, BlogTopicResolver],
  controllers: [BlogPublicController],
})
export class BlogModule {}
