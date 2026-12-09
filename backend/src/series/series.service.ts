import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from '../catalog/catalog-cache.service.js';
import { catalogSharingOrganizationIds, invalidateOrganizationCatalogs } from '../catalog/shared-category.js';
import { CreateSeriesInput, UpdateSeriesInput } from './dto/series.input.js';

@Injectable()
export class SeriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogCache: CatalogCacheService,
  ) {}

  findByBrand(organizationId: string, brandId: string) {
    return this.prisma.series.findMany({
      where: { brandId, brand: { organizationId } },
      orderBy: { name: 'asc' },
    });
  }

  findOne(organizationId: string, id: string) {
    return this.prisma.series.findFirst({ where: { id, brand: { organizationId } } });
  }

  findBrand(organizationId: string, brandId: string) {
    return this.prisma.brand.findFirst({ where: { id: brandId, organizationId } });
  }

  async create(organizationId: string, input: CreateSeriesInput) {
    await this.assertOwnedBrand(organizationId, input.brandId);

    const existing = await this.prisma.series.findUnique({
      where: { brandId_name: { brandId: input.brandId, name: input.name } },
    });
    if (existing) {
      throw new ConflictException(
        'This brand already has a series with that name',
      );
    }

    const series = await this.prisma.series.create({
      data: { name: input.name, brandId: input.brandId },
    });
    await this.catalogCache.invalidateOrganization(organizationId);
    return series;
  }

  async update(organizationId: string, input: UpdateSeriesInput) {
    const existing = await this.prisma.series.findFirst({
      where: { id: input.id, brand: { organizationId } },
    });
    if (!existing) {
      throw new NotFoundException('Series not found');
    }

    const catalogs = await catalogSharingOrganizationIds(this.prisma, organizationId);
    const series = await this.prisma.series.update({
      where: { id: input.id },
      data: { name: input.name ?? undefined },
    });
    await invalidateOrganizationCatalogs(this.catalogCache, catalogs);
    return series;
  }

  async delete(organizationId: string, id: string) {
    const existing = await this.prisma.series.findFirst({
      where: { id, brand: { organizationId } },
    });
    if (!existing) {
      throw new NotFoundException('Series not found');
    }

    const productCount = await this.prisma.product.count({
      where: { seriesId: id },
    });
    if (productCount > 0) {
      throw new ConflictException('Cannot delete a series that has products');
    }

    await this.prisma.series.delete({ where: { id } });
    await this.catalogCache.invalidateOrganization(organizationId);
    return true;
  }

  private async assertOwnedBrand(organizationId: string, brandId: string) {
    const brand = await this.prisma.brand.findFirst({ where: { id: brandId, organizationId } });
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }
  }
}
