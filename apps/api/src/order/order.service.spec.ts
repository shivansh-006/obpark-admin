import { BadRequestException, NotFoundException } from '@nestjs/common';
import { OrderStatus } from '@prisma/client';

jest.mock('./order-invoice-pdf.service', () => ({
  OrderInvoicePdfService: jest.fn(),
}));

import { OrderService } from './order.service';

describe('OrderService', () => {
  let service: OrderService;
  let prisma: any;
  let mailService: any;
  let orderInvoicePdfService: any;

  beforeEach(() => {
    prisma = {
      order: {
        findMany: jest.fn(),
        count: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      payment: {
        update: jest.fn(),
      },
    };
    mailService = {
      sendVendorDispatchAlert: jest.fn().mockResolvedValue(true),
    };
    orderInvoicePdfService = {
      generatePdfBuffer: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4')),
    };
    service = new OrderService(prisma, mailService, orderInvoicePdfService);
  });

  it('prefers SUCCESS payment when an order has multiple payment attempts', async () => {
    prisma.order.findMany.mockResolvedValue([
      {
        id: 'ord-1',
        orderNumber: 'OP-1001',
        status: OrderStatus.CONFIRMED,
        subtotal: 1000,
        discount: 0,
        tax: 180,
        shippingCharge: 0,
        totalAmount: 1180,
        shippingAddress: null,
        items: [],
        payments: [
          { status: 'PENDING', amount: 1180, gateway: 'RAZORPAY' },
          { status: 'SUCCESS', amount: 1180, gateway: 'RAZORPAY' },
        ],
        user: { firstName: 'A', lastName: 'B', email: 'a@b.com' },
        createdAt: new Date(),
      },
    ]);
    prisma.order.count.mockResolvedValue(1);

    const res = await service.listOrders(10, 0);
    expect(res.orders[0].paymentStatus).toBe('SUCCESS');
    expect(res.orders[0].payment?.status).toBe('SUCCESS');
  });

  it('rejects updating an unpaid PENDING order to PROCESSING or CONFIRMED', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'ord-unpaid',
      orderNumber: 'OP-2001',
      status: OrderStatus.PENDING,
      totalAmount: 500,
      payments: [{ status: 'PENDING' }],
    });

    await expect(
      service.updateStatus('ord-unpaid', OrderStatus.PROCESSING),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it('allows cancelling an unpaid PENDING order and throws NotFoundException when missing', async () => {
    prisma.order.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.updateStatus('missing-id', OrderStatus.CANCELLED),
    ).rejects.toBeInstanceOf(NotFoundException);

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'ord-unpaid',
      orderNumber: 'OP-2001',
      status: OrderStatus.PENDING,
      totalAmount: 500,
      payments: [{ status: 'PENDING' }],
    });
    prisma.order.update.mockResolvedValue({
      id: 'ord-unpaid',
      status: OrderStatus.CANCELLED,
    });

    const updated = await service.updateStatus('ord-unpaid', OrderStatus.CANCELLED);
    expect(updated.status).toBe(OrderStatus.CANCELLED);
  });

  it('confirms a pending COD payment and rejects non-COD orders', async () => {
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'ord-rzp',
      orderNumber: 'OP-3001',
      payments: [{ id: 'p-1', gateway: 'RAZORPAY', status: 'PENDING' }],
    });
    await expect(service.confirmCodPayment('ord-rzp')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'ord-cod',
      orderNumber: 'OP-3002',
      payments: [{ id: 'p-2', gateway: 'COD', status: 'PENDING', paidAt: null }],
    });
    prisma.payment.update.mockResolvedValueOnce({
      id: 'p-2',
      gateway: 'COD',
      status: 'SUCCESS',
    });
    const res = await service.confirmCodPayment('ord-cod');
    expect(res.alreadyConfirmed).toBe(false);
    expect(res.payment.status).toBe('SUCCESS');
    expect(prisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'p-2' },
        data: expect.objectContaining({ status: 'SUCCESS' }),
      }),
    );
  });
});
