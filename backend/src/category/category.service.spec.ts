import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { CategoryService } from './category.service.js';

describe('CategoryService', () => {
  let service: CategoryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [CategoryService,
        { provide: PrismaService, useValue: {} },
        { provide: CatalogCacheService, useValue: new CatalogCacheService() },
      ],
    }).compile();

    service = module.get<CategoryService>(CategoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
