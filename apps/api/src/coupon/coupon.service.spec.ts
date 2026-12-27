import { BadRequestException } from '@nestjs/common';
import { DiscountType } from '@prisma/client';
import { CouponService } from './coupon.service';

describe('CouponService', () => {
  it('rejects percentage discounts above 100', async () => {
    const prisma = { coupon: { findUnique: jest.fn(), create: jest.fn() } } as any;
    const service = new CouponService(prisma);

    await expect(
      service.createCoupon({
        code: 'OVER100',
        discountType: DiscountType.PERCENTAGE,
        discountValue: 120,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.coupon.create).not.toHaveBeenCalled();
  });

  it('parses date-only expiresAt as end of day in IST', async () => {
    const prisma = {
      coupon: {
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(async ({ data }: any) => ({ ...data, id: 'c1' })),
      },
    } as any;
    const service = new CouponService(prisma);

    await service.createCoupon({
      code: 'SAVE10',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      expiresAt: '2026-12-31',
    });

    const created = prisma.coupon.create.mock.calls[0][0].data;
    expect(created.expiresAt).toEqual(new Date('2026-12-31T23:59:59.999+05:30'));
  });
});
