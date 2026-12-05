import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

const ctxFor = (user?: { role: Role }) =>
  ({
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  }) as unknown as ExecutionContext;

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);
  const meta = (values: Record<string, unknown>) =>
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => values[key as string]);

  afterEach(() => jest.restoreAllMocks());

  it('allows routes without @Roles', () => {
    meta({});
    expect(guard.canActivate(ctxFor({ role: Role.CUSTOMER }))).toBe(true);
  });

  it('allows a matching role', () => {
    meta({ [ROLES_KEY]: [Role.ADMIN] });
    expect(guard.canActivate(ctxFor({ role: Role.ADMIN }))).toBe(true);
  });

  it('forbids a non-matching role', () => {
    meta({ [ROLES_KEY]: [Role.ADMIN] });
    expect(() => guard.canActivate(ctxFor({ role: Role.CUSTOMER }))).toThrow(ForbiddenException);
  });

  it('forbids when no user is attached', () => {
    meta({ [ROLES_KEY]: [Role.CUSTOMER] });
    expect(() => guard.canActivate(ctxFor(undefined))).toThrow(ForbiddenException);
  });

  it('skips public routes', () => {
    meta({ [IS_PUBLIC_KEY]: true, [ROLES_KEY]: [Role.ADMIN] });
    expect(guard.canActivate(ctxFor(undefined))).toBe(true);
  });
});
