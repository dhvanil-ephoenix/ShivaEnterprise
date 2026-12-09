import type { ExecutionContext } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RequireOrgGuard } from './require-org.guard.js';
import { RequestWindow } from './request-window.js';

function session(verify: () => unknown, memberships: { organizationId: string }[]) {
  const req = { cookies: { admin_jwt: 'test-session' } };
  const context = {
    getArgs: () => [null, {}, { req }, {}], getClass: () => class {}, getHandler: () => () => {}, getType: () => 'graphql',
  } as unknown as ExecutionContext;
  const findUnique = vi.fn().mockResolvedValue({ email: 'member@example.test', memberships });
  const guard = new JwtAuthGuard({ verify } as unknown as JwtService, { adminUser: { findUnique } } as unknown as PrismaService);
  return { guard, context, findUnique };
}

it('requires a current membership for an organization operation', async () => {
  for (const memberships of [[], [{ organizationId: 'org' }]]) {
    const { guard, context } = session(() => ({ sub: 'member', orgId: 'org' }), memberships);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    const authorize = () => new RequireOrgGuard().canActivate(context);
    if (memberships.length) expect(authorize()).toBe(true);
    else expect(authorize).toThrow('No active organization');
  }
});

it('rejects an expired JWT before looking up the user', async () => {
  const { guard, context, findUnique } = session(() => { throw new Error('expired'); }, []);
  await expect(guard.canActivate(context)).rejects.toThrow('expired session');
  expect(findUnique).not.toHaveBeenCalled();
});

it('limits independent callers until the end of the window', () => {
  const window = new RequestWindow(1, 100);
  window.consume('a', 0);
  window.consume('b', 50);
  expect(() => window.consume('a', 99)).toThrow('Too many');
  window.consume('a', 100);
  expect(() => window.consume('b', 100)).toThrow('Too many');
});
