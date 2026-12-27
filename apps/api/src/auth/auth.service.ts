import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';

export const ALLOWED_OBPARK_ROLES: readonly string[] = [
  'ADMIN_OBPARK',
  'SUPER_ADMIN_OBPARK',
  'SUPER_ADMIN',
];

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(email: string, password: string, name: string) {
    const cleanEmail = email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: cleanEmail,
        name: name.trim(),
        passwordHash,
        role: 'ADMIN_OBPARK',
        isActive: true,
      },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });

    return { user };
  }

  async listAdmins() {
    const admins = await this.prisma.user.findMany({
      where: { role: { in: ALLOWED_OBPARK_ROLES as any } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
    return { admins };
  }

  async updateAdminStatus(
    targetId: string,
    isActive: boolean,
    requesterId: string,
  ) {
    if (targetId === requesterId && !isActive) {
      throw new BadRequestException(
        'You cannot deactivate your own admin account.',
      );
    }
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true },
    });
    if (!target || !ALLOWED_OBPARK_ROLES.includes(target.role)) {
      throw new NotFoundException('Admin account not found.');
    }

    const updated = await this.prisma.user.update({
      where: { id: targetId },
      data: { isActive },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Immediately revoke all active sessions when an admin is deactivated
    if (!isActive) {
      await this.prisma.session.deleteMany({ where: { userId: targetId } });
    }

    return {
      admin: updated,
      message: isActive
        ? 'Admin account activated successfully.'
        : 'Admin account deactivated and signed out of all sessions.',
    };
  }

  async deleteAdmin(targetId: string, requesterId: string) {
    if (targetId === requesterId) {
      throw new BadRequestException('You cannot delete your own admin account.');
    }
    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, role: true },
    });
    if (!target || !ALLOWED_OBPARK_ROLES.includes(target.role)) {
      throw new NotFoundException('Admin account not found.');
    }
    await this.prisma.session.deleteMany({ where: { userId: targetId } });
    await this.prisma.user.delete({ where: { id: targetId } });
    return { success: true, message: 'Admin account deleted successfully' };
  }

  async login(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();
    const user =
      (await this.prisma.user.findFirst({
        where: { email: { equals: cleanEmail, mode: 'insensitive' } },
      })) || (await this.prisma.user.findUnique({ where: { email } }));
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    if (!ALLOWED_OBPARK_ROLES.includes(user.role)) {
      throw new ForbiddenException(
        'Access denied: account role is not authorized for ObPark Admin',
      );
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        'Your admin account is inactive. Please contact a Super Admin.',
      );
    }

    return this.issueTokens(user.id, user.email, user.role);
  }

  async refresh(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
    });
    if (!session || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: session.userId },
    });
    if (!user) throw new UnauthorizedException('User not found');

    await this.prisma.session.deleteMany({
      where: { id: session.id },
    });

    if (!ALLOWED_OBPARK_ROLES.includes(user.role)) {
      throw new ForbiddenException(
        'Access denied: account role is not authorized for ObPark Admin',
      );
    }

    if (!user.isActive) {
      await this.prisma.session.deleteMany({ where: { userId: user.id } });
      throw new ForbiddenException(
        'Your admin account is inactive. Please contact a Super Admin.',
      );
    }

    return this.issueTokens(user.id, user.email, user.role);
  }

  async logout(refreshToken: string) {
    await this.prisma.session.deleteMany({ where: { refreshToken } });
    return { success: true };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    if (!currentPassword || !newPassword) {
      throw new BadRequestException(
        'Current password and new password are required',
      );
    }
    if (newPassword.length < 6) {
      throw new BadRequestException(
        'New password must be at least 6 characters long',
      );
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid)
      throw new BadRequestException('Current password does not match');

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });

    return { success: true, message: 'Password changed successfully' };
  }

  private async issueTokens(userId: string, email: string, role: string) {
    const accessToken = this.jwt.sign(
      { sub: userId, email, role },
      { expiresIn: '10d' },
    );
    const refreshToken = this.jwt.sign(
      { sub: userId, jti: crypto.randomUUID() },
      { secret: env.JWT_REFRESH_SECRET, expiresIn: '10d' },
    );

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 10);

    await this.prisma.session.create({
      data: { userId, refreshToken, expiresAt },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    return {
      user: {
        id: user!.id,
        email: user!.email,
        name:
          user!.name ||
          `${user!.firstName || ''} ${user!.lastName || ''}`.trim() ||
          'Admin',
        firstName: user!.firstName ?? '',
        lastName: user!.lastName ?? '',
        role: user!.role,
      },
      accessToken,
      refreshToken,
    };
  }
}
