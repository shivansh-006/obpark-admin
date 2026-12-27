import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Res,
  Req,
  UseGuards,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import type { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { ChangePasswordDto, LoginDto, RegisterDto, UpdateAdminStatusDto } from './auth.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { CurrentUser } from './current-user.decorator';
import { env } from '../config/env';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SUPER_ADMIN_OBPARK')
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    const result = await this.authService.register(
      dto.email,
      dto.password,
      dto.name,
    );
    return { user: result.user, message: 'Admin user created successfully' };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SUPER_ADMIN_OBPARK')
  @Get('admins')
  async listAdmins() {
    return this.authService.listAdmins();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SUPER_ADMIN_OBPARK')
  @Patch('admins/:id/status')
  async updateAdminStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAdminStatusDto,
    @CurrentUser() user: { userId: string },
  ) {
    return this.authService.updateAdminStatus(id, dto.isActive, user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'SUPER_ADMIN_OBPARK')
  @Delete('admins/:id')
  async deleteAdmin(
    @Param('id') id: string,
    @CurrentUser() user: { userId: string },
  ) {
    return this.authService.deleteAdmin(id, user.userId);
  }

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(dto.email, dto.password);
    this.setSessionCookies(
      res,
      result.refreshToken,
      result.user.id,
      result.user.role,
    );
    return { user: result.user, accessToken: result.accessToken };
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    this.assertRequestedWithHeader(req);
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }
    const result = await this.authService.refresh(refreshToken);
    this.setSessionCookies(
      res,
      result.refreshToken,
      result.user.id,
      result.user.role,
    );
    return { user: result.user, accessToken: result.accessToken };
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.assertRequestedWithHeader(req);
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) await this.authService.logout(refreshToken);
    const cookieOptions = this.getCookieOptions();
    res.clearCookie('refreshToken', cookieOptions);
    res.clearCookie('admin_session', cookieOptions);
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Patch('password')
  async changePassword(
    @CurrentUser() user: { userId: string },
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(
      user.userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  private assertRequestedWithHeader(req: Request) {
    const header = req.headers['x-requested-with'];
    const value = Array.isArray(header) ? header[0] : header;
    if (value?.toLowerCase() !== 'xmlhttprequest') {
      throw new ForbiddenException('Missing required X-Requested-With header');
    }
  }

  private getCookieOptions() {
    const isProd = env.NODE_ENV === 'production';
    const secure =
      process.env.COOKIE_SECURE !== undefined
        ? process.env.COOKIE_SECURE === 'true'
        : isProd;
    const domain =
      process.env.COOKIE_DOMAIN !== undefined
        ? process.env.COOKIE_DOMAIN || undefined
        : isProd
          ? '.obpark.in'
          : undefined;
    return {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure,
      domain,
      path: '/',
    };
  }

  private createSignedAdminSession(userId: string, role: string): string {
    const secret = env.ADMIN_SESSION_SECRET || env.JWT_SECRET;
    const exp = Math.floor(Date.now() / 1000) + 10 * 24 * 60 * 60;
    const payloadB64 = Buffer.from(
      JSON.stringify({ sub: userId, role, exp }),
    ).toString('base64url');
    const sigB64 = crypto
      .createHmac('sha256', secret)
      .update(payloadB64)
      .digest('base64url');
    return `${payloadB64}.${sigB64}`;
  }

  private setSessionCookies(
    res: Response,
    refreshToken: string,
    userId: string,
    role: string,
  ) {
    const cookieOptions = this.getCookieOptions();
    const maxAge = 10 * 24 * 60 * 60 * 1000;
    res.cookie('refreshToken', refreshToken, {
      ...cookieOptions,
      maxAge,
    });
    res.cookie('admin_session', this.createSignedAdminSession(userId, role), {
      ...cookieOptions,
      maxAge,
    });
  }
}
