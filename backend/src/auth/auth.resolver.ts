import { UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { Request, Response } from 'express';
import { RequestWindow } from './request-window.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { LoginInput } from './dto/login.input.js';
import { AdminUserModel, AuthPayload } from './models/auth.model.js';
import { CurrentUser } from './current-user.decorator.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import type { RequestUser } from './jwt-auth.guard.js';
import { setSessionCookie, clearSessionCookie } from './session-cookie.util.js';

@Resolver()
export class AuthResolver {
  private readonly loginAccounts = new RequestWindow(15, 5 * 60_000);
  private readonly loginPeers = new RequestWindow(300, 60_000);

  constructor(
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
  ) {}

  @Mutation(() => AuthPayload)
  async login(
    @Args('input') input: LoginInput,
    @Context('req') req: Request,
    @Context('res') res: Response,
  ): Promise<AuthPayload> {
    this.loginPeers.consume(req.socket.remoteAddress ?? 'unknown');
    this.loginAccounts.consume(input.email.trim().toLowerCase());
    const { token, user } = await this.authService.validateAndSignIn(
      input.email,
      input.password,
    );

    setSessionCookie(res, token);

    return { user: { id: user.id, email: user.email } };
  }

  @Mutation(() => Boolean)
  logout(@Context('res') res: Response): boolean {
    clearSessionCookie(res);
    return true;
  }

  @UseGuards(JwtAuthGuard)
  @Query(() => AdminUserModel)
  async me(@CurrentUser() currentUser: RequestUser): Promise<AdminUserModel> {
    const organization = currentUser.organizationId
      ? await this.prisma.organization.findUnique({
          where: { id: currentUser.organizationId },
        })
      : null;

    return {
      id: currentUser.id,
      email: currentUser.email,
      organization: organization ? { id: organization.id, name: organization.name } : null,
    };
  }
}
