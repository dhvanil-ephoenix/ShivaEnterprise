import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { SeriesService } from './series.service.js';

describe('SeriesService', () => {
  let service: SeriesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SeriesService,
        { provide: PrismaService, useValue: {} },
        { provide: CatalogCacheService, useValue: new CatalogCacheService() },
      ],
    }).compile();

    service = module.get<SeriesService>(SeriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
