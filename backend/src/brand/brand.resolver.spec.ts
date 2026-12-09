import { PrismaService } from '../prisma/prisma.service.js';
import { BrandService } from './brand.service.js';
import { StorageService } from '../storage/storage.service.js';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { BrandResolver } from './brand.resolver.js';

describe('BrandResolver', () => {
  let resolver: BrandResolver;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BrandResolver,
        { provide: BrandService, useValue: {} },
        { provide: StorageService, useValue: {} },
        { provide: PrismaService, useValue: {} },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    resolver = module.get<BrandResolver>(BrandResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });
});
