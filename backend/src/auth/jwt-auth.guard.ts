import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';

export interface RequestUser {
  id: string;
  email: string;
  organizationId: string | null;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ctx = GqlExecutionContext.create(context);
    const { req } = ctx.getContext();
    const token: string | undefined = req?.cookies?.admin_jwt;

    if (!token) {
      throw new UnauthorizedException('Not authenticated');
    }

    let payload: { sub: string; email: string; orgId: string | null };
    try {
      payload = this.jwtService.verify(token);
      if (typeof payload.sub !== 'string' || !payload.sub) throw new Error();
    } catch {
      throw new UnauthorizedException('Invalid or expired session');
    }

    const user = await this.prisma.adminUser.findUnique({
      where: { id: payload.sub },
      select: {
        email: true,
        memberships: { where: { organizationId: payload.orgId ?? '' }, select: { organizationId: true }, take: 1 },
      },
    });
    if (!user) throw new UnauthorizedException('Invalid or expired session');
    req.user = {
      id: payload.sub,
      email: user.email,
      organizationId: user.memberships[0]?.organizationId ?? null,
    } satisfies RequestUser;
    return true;
  }
}
