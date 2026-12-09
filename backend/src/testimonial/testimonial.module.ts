import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { TestimonialResolver, TestimonialController } from './testimonial.resolver.js';
import { CatalogCacheModule } from '../catalog/catalog-cache.module.js';

@Module({ imports: [AuthModule, CatalogCacheModule], providers: [TestimonialResolver], controllers: [TestimonialController] })
export class TestimonialModule {}
