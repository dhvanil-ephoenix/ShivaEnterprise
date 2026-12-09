import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateAndSignIn(email: string, password: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const [passwordMatches, orgId] = await Promise.all([
      bcrypt.compare(password, user.passwordHash),
      this.resolveActiveOrgId(user.id, user.lastActiveOrganizationId),
    ]);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { token } = this.issueSession(user.id, user.email, orgId);
    return { token, user };
  }

  /** Picks a deterministic active org for a fresh session: the user's
   * last-active org if they're still a member, otherwise their earliest
   * membership, otherwise null (a user with zero orgs can still log in). */
  private async resolveActiveOrgId(
    userId: string,
    lastActiveOrganizationId: string | null,
  ): Promise<string | null> {
    if (lastActiveOrganizationId) {
      const stillMember = await this.prisma.orgMembership.findUnique({
        where: {
          organizationId_userId: {
            organizationId: lastActiveOrganizationId,
            userId,
          },
        },
      });
      if (stillMember) return lastActiveOrganizationId;
    }

    const earliestMembership = await this.prisma.orgMembership.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    return earliestMembership?.organizationId ?? null;
  }

  issueSession(userId: string, email: string, orgId: string | null) {
    const token = this.jwtService.sign({ sub: userId, email, orgId });
    return { token };
  }

  async findById(id: string) {
    return this.prisma.adminUser.findUnique({ where: { id } });
  }
}
