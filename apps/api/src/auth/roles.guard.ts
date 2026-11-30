import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user?.role) return false;

    const adminRoles = [
      'ADMIN',
      'SUPER_ADMIN',
      'ADMIN_OBPARK',
      'SUPER_ADMIN_OBPARK',
    ];

    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    if (requiredRoles.includes('ADMIN') && adminRoles.includes(user.role)) {
      return true;
    }

    return requiredRoles.includes(user.role);
  }
}
