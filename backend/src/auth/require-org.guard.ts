import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { RequestUser } from './jwt-auth.guard.js';

/** Runs after JwtAuthGuard. Ensures the session has an active organization
 * before reaching any catalog/dashboard resolver — keeps `organizationId`
 * non-nullable everywhere downstream in the service layer. */
@Injectable()
export class RequireOrgGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const ctx = GqlExecutionContext.create(context);
    const { req } = ctx.getContext();
    const user: RequestUser | undefined = req?.user;

    if (!user?.organizationId) {
      throw new ForbiddenException('No active organization');
    }

    return true;
  }
}
