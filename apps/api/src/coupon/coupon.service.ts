import {
  BadRequestException,
  Injectable,
  NotFoundException,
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
  // Date-only strings (e.g. "2026-12-24") expire at end of day in IST, matching obpark-backend.
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return new Date(`${trimmed}T23:59:59.999+05:30`);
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

  async createCoupon(dto: CreateCouponDto) {
    if (dto.discountType === DiscountType.PERCENTAGE && dto.discountValue > 100) {
      throw new BadRequestException('Percentage discount cannot be more than 100.');
    }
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
