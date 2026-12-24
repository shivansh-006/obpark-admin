import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';
import { ALLOWED_OBPARK_ROLES } from './auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: env.JWT_SECRET,
    });
  }

  async validate(payload: { sub: string; email: string; role: string }) {
    if (!payload?.sub) {
      throw new UnauthorizedException('Malformed token payload');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!user) {
      throw new UnauthorizedException(
        'User account no longer exists or has been revoked',
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Your admin account is inactive. Please contact a Super Admin.',
      );
    }

    if (!ALLOWED_OBPARK_ROLES.includes(user.role)) {
      throw new UnauthorizedException(
        'User role is no longer authorized for ObPark Admin',
      );
    }

    return { userId: user.id, email: user.email, role: user.role };
  }
}
