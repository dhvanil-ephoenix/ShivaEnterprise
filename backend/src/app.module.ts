import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppResolver } from './app.resolver.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { StorageModule } from './storage/storage.module.js';
import { AuthModule } from './auth/auth.module.js';
import { OrganizationModule } from './organization/organization.module.js';
import { CategoryModule } from './category/category.module.js';
import { BrandModule } from './brand/brand.module.js';
import { SeriesModule } from './series/series.module.js';
import { ProductModule } from './product/product.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { TestimonialModule } from './testimonial/testimonial.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { BlogModule } from './blog/blog.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate(env) {
        for (const name of ['DATABASE_URL', 'JWT_SECRET', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
          if (!env[name]?.trim()) throw new Error('Missing backend configuration: ' + name);
        }
        return env;
      },
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      playground: false,
      introspection: process.env.GRAPHQL_INTROSPECTION === 'true'
        || (process.env.GRAPHQL_INTROSPECTION !== 'false' && process.env.NODE_ENV !== 'production'),
      context: ({ req, res }: { req: unknown; res: unknown }) => ({ req, res }),
    }),
    PrismaModule,
    StorageModule,
    AuthModule,
    OrganizationModule,
    CategoryModule,
    BrandModule,
    SeriesModule,
    ProductModule,
    DashboardModule,
    CatalogModule,
    TestimonialModule,
    BlogModule,
  ],
  controllers: [AppController],
  providers: [AppService, AppResolver],
})
export class AppModule {}
