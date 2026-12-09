import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrganizationInput, RenameOrganizationInput } from './dto/organization.input.js';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  findMine(userId: string) {
    return this.prisma.organization.findMany({
      where: { memberships: { some: { userId } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(userId: string, input: CreateOrganizationInput) {
    const baseSlug = slugify(input.name);
    let slug = baseSlug;
    let suffix = 1;
    while (await this.prisma.organization.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${++suffix}`;
    }

    const organization = await this.prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({ data: { name: input.name, slug } });
      await tx.orgMembership.create({ data: { organizationId: org.id, userId } });
      return org;
    });

    await this.prisma.adminUser.update({
      where: { id: userId },
      data: { lastActiveOrganizationId: organization.id },
    });

    return organization;
  }

  async switchTo(userId: string, organizationId: string) {
    const membership = await this.prisma.orgMembership.findUnique({
      where: { organizationId_userId: { organizationId, userId } },
    });
    if (!membership) {
      throw new ForbiddenException('You are not a member of this organization');
    }

    await this.prisma.adminUser.update({
      where: { id: userId },
      data: { lastActiveOrganizationId: organizationId },
    });

    return this.prisma.organization.findUniqueOrThrow({ where: { id: organizationId } });
  }

  async rename(organizationId: string, input: RenameOrganizationInput) {
    const existing = await this.prisma.organization.findUnique({ where: { id: organizationId } });
    if (!existing) {
      throw new NotFoundException('Organization not found');
    }

    return this.prisma.organization.update({
      where: { id: organizationId },
      data: { name: input.name },
    });
  }
}
