import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DiscountType } from '@prisma/client';

export interface CreateCouponDto {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderValue?: number;
  maxUses?: number;
  expiresAt?: string;
}

function parseExpiryDate(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim();
  // Date-only strings (e.g. "2026-12-24") should expire at END of that day, not midnight UTC
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59.999Z`);
  }
  return new Date(trimmed);
}

function serializeCoupon(coupon: any) {
  return {
    ...coupon,
    discountValue: Number(coupon.discountValue),
    minOrderValue:
      coupon.minOrderValue !== null && coupon.minOrderValue !== undefined
        ? Number(coupon.minOrderValue)
        : null,
  };
}

@Injectable()
export class CouponService {
  constructor(private prisma: PrismaService) {}

  async validateCoupon(code: string, orderSubtotal: number) {
    const cleanCode = (code || '').trim().toUpperCase();
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: cleanCode },
    });
    if (!coupon || !coupon.isActive)
      throw new NotFoundException('Invalid or expired coupon code');
    if (coupon.expiresAt) {
      const expires = new Date(coupon.expiresAt);
      if (
        expires.getUTCHours() === 0 &&
        expires.getUTCMinutes() === 0 &&
        expires.getUTCSeconds() === 0 &&
        expires.getUTCMilliseconds() === 0
      ) {
        expires.setUTCHours(23, 59, 59, 999);
      }
      if (expires < new Date()) {
        throw new BadRequestException('This coupon has expired');
      }
    }
    if (coupon.maxUses !== null && coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses)
      throw new BadRequestException('This coupon has reached its usage limit');
    if (coupon.minOrderValue !== null && Number(coupon.minOrderValue) > 0 && orderSubtotal < Number(coupon.minOrderValue)) {
      throw new BadRequestException(
        `Minimum order value of ₹${Number(coupon.minOrderValue)} required`,
      );
    }
    const discount =
      coupon.discountType === DiscountType.FLAT
        ? Math.min(Number(coupon.discountValue), orderSubtotal)
        : +((orderSubtotal * Number(coupon.discountValue)) / 100).toFixed(2);
    return {
      coupon: serializeCoupon(coupon),
      discount,
      finalTotal: +(orderSubtotal - discount).toFixed(2),
    };
  }

  async createCoupon(dto: CreateCouponDto) {
    const cleanCode = dto.code.trim().toUpperCase();
    const existing = await this.prisma.coupon.findUnique({
      where: { code: cleanCode },
    });
    if (existing) throw new ConflictException('Coupon code already exists');
    const created = await this.prisma.coupon.create({
      data: {
        code: cleanCode,
        description: dto.description?.trim() || null,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minOrderValue:
          dto.minOrderValue !== undefined && dto.minOrderValue !== null && dto.minOrderValue > 0
            ? dto.minOrderValue
            : null,
        maxUses:
          dto.maxUses !== undefined && dto.maxUses !== null && dto.maxUses > 0
            ? dto.maxUses
            : null,
        expiresAt: parseExpiryDate(dto.expiresAt),
      },
    });
    return serializeCoupon(created);
  }

  async listCoupons() {
    const coupons = await this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return coupons.map(serializeCoupon);
  }

  async toggleCoupon(couponId: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id: couponId },
    });
    if (!coupon) throw new NotFoundException('Coupon not found');
    const updated = await this.prisma.coupon.update({
      where: { id: couponId },
      data: { isActive: !coupon.isActive },
    });
    return serializeCoupon(updated);
  }

  async deleteCoupon(couponId: string) {
    const coupon = await this.prisma.coupon.findUnique({
      where: { id: couponId },
    });
    if (!coupon) throw new NotFoundException('Coupon not found');
    await this.prisma.coupon.delete({ where: { id: couponId } });
    return { success: true, message: 'Coupon deleted successfully' };
  }
}
