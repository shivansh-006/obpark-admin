import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { RolesGuard } from './roles.guard';
import { env } from '../config/env';

describe('AuthService & AuthController security', () => {
  let prisma: {
    user: { findFirst: jest.Mock; findUnique: jest.Mock; findMany: jest.Mock };
    session: {
      create: jest.Mock;
      findUnique: jest.Mock;
      deleteMany: jest.Mock;
    };
  };
  let jwtService: JwtService;
  let authService: AuthService;
  let authController: AuthController;

  beforeEach(() => {
    prisma = {
      user: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
      },
      session: {
        create: jest.fn().mockResolvedValue({ id: 'sess-1' }),
        findUnique: jest.fn(),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    jwtService = new JwtService({ secret: env.JWT_SECRET });
    authService = new AuthService(prisma as any, jwtService);
    authController = new AuthController(authService);
  });

  it('rejects non-ObPark-Admin roles on login and allows ADMIN_OBPARK', async () => {
    const passwordHash = await bcrypt.hash('secret123', 4);

    for (const role of ['CUSTOMER', 'VENDOR', 'ADMIN_OBCREW']) {
      prisma.user.findFirst.mockResolvedValueOnce({
        id: 'u-denied',
        email: 'user@obpark.in',
        passwordHash,
        role,
      });
      await expect(
        authService.login('user@obpark.in', 'secret123'),
      ).rejects.toThrow(ForbiddenException);
    }

    const adminUser = {
      id: 'u-admin',
      email: 'admin@obpark.in',
      name: 'Admin',
      firstName: 'Admin',
      lastName: '',
      passwordHash,
      role: 'ADMIN_OBPARK',
      isActive: true,
    };
    prisma.user.findFirst.mockResolvedValueOnce(adminUser);
    prisma.user.findUnique.mockResolvedValueOnce(adminUser);

    const result = await authService.login('admin@obpark.in', 'secret123');
    expect(result.user.role).toBe('ADMIN_OBPARK');
    expect(result.accessToken).toBeTruthy();
    expect(result.refreshToken).toBeTruthy();
  });

  it('rejects revoked/non-admin role on refresh', async () => {
    prisma.session.findUnique.mockResolvedValueOnce({
      id: 'sess-1',
      userId: 'u-1',
      refreshToken: 'rt-1',
      expiresAt: new Date(Date.now() + 60_000),
    });
    prisma.user.findUnique.mockResolvedValueOnce({
      id: 'u-1',
      email: 'user@obpark.in',
      role: 'CUSTOMER',
    });

    await expect(authService.refresh('rt-1')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.session.deleteMany).toHaveBeenCalledWith({
      where: { id: 'sess-1' },
    });
  });

  it('requires X-Requested-With: XMLHttpRequest on refresh and logout', async () => {
    const res = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as unknown as Response;

    await expect(
      authController.refresh(
        { headers: {}, cookies: { refreshToken: 'rt' } } as unknown as Request,
        res,
      ),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      authController.logout(
        { headers: {}, cookies: { refreshToken: 'rt' } } as unknown as Request,
        res,
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('sets signed HttpOnly admin_session and refreshToken cookies on login and clears both on logout', async () => {
    const passwordHash = await bcrypt.hash('secret123', 4);
    const adminUser = {
      id: 'u-admin',
      email: 'admin@obpark.in',
      name: 'Admin',
      firstName: 'Admin',
      lastName: '',
      passwordHash,
      role: 'SUPER_ADMIN_OBPARK',
      isActive: true,
    };
    prisma.user.findFirst.mockResolvedValueOnce(adminUser);
    prisma.user.findUnique.mockResolvedValueOnce(adminUser);

    const cookieCalls: Array<{
      name: string;
      value: string;
      options: Record<string, unknown>;
    }> = [];
    const clearCalls: Array<{
      name: string;
      options: Record<string, unknown>;
    }> = [];
    const res = {
      cookie: (
        name: string,
        value: string,
        options: Record<string, unknown>,
      ) => {
        cookieCalls.push({ name, value, options });
      },
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearCalls.push({ name, options });
      },
    } as unknown as Response;

    await authController.login(
      { email: 'admin@obpark.in', password: 'secret123' },
      res,
    );

    const refreshCookie = cookieCalls.find((c) => c.name === 'refreshToken');
    const adminSessionCookie = cookieCalls.find(
      (c) => c.name === 'admin_session',
    );
    expect(refreshCookie?.options.httpOnly).toBe(true);
    expect(adminSessionCookie?.options.httpOnly).toBe(true);
    expect(adminSessionCookie?.value).not.toBe('true');

    const [payloadB64, sigB64] = adminSessionCookie!.value.split('.');
    const expectedSig = crypto
      .createHmac('sha256', env.ADMIN_SESSION_SECRET || env.JWT_SECRET)
      .update(payloadB64)
      .digest('base64url');
    expect(sigB64).toBe(expectedSig);

    await authController.logout(
      {
        headers: { 'x-requested-with': 'XMLHttpRequest' },
        cookies: { refreshToken: refreshCookie!.value },
      } as unknown as Request,
      res,
    );

    expect(clearCalls.map((c) => c.name)).toEqual([
      'refreshToken',
      'admin_session',
    ]);
    expect(clearCalls[0].options.httpOnly).toBe(true);
    expect(clearCalls[1].options.path).toBe('/');
  });

  it('rejects refresh without refreshToken cookie even with X-Requested-With header', async () => {
    const res = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as unknown as Response;
    await expect(
      authController.refresh(
        {
          headers: { 'x-requested-with': 'XMLHttpRequest' },
          cookies: {},
        } as unknown as Request,
        res,
      ),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('restricts POST /auth/register to SUPER_ADMIN roles and blocks ADMIN_OBPARK', () => {
    const guard = new RolesGuard(new Reflector());
    const makeCtx = (role: string) =>
      ({
        getHandler: () => AuthController.prototype.register,
        getClass: () => AuthController,
        switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
      }) as unknown as ExecutionContext;

    expect(guard.canActivate(makeCtx('SUPER_ADMIN'))).toBe(true);
    expect(guard.canActivate(makeCtx('SUPER_ADMIN_OBPARK'))).toBe(true);
    expect(guard.canActivate(makeCtx('ADMIN_OBPARK'))).toBe(false);
    expect(guard.canActivate(makeCtx('ADMIN'))).toBe(false);
  });

  it('lists ObPark admin users without passwordHash', async () => {
    const rows = [
      {
        id: 'a-1',
        email: 'admin@obpark.in',
        name: 'Primary Admin',
        role: 'ADMIN_OBPARK',
        isActive: true,
        createdAt: new Date('2026-12-23T00:00:00Z'),
      },
    ];
    prisma.user.findMany.mockResolvedValueOnce(rows);

    const res = await authController.listAdmins();

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
      }),
    );
    expect(res).toEqual({ admins: rows });
  });
});
