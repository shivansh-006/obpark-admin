import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { OrderInvoicePdfService } from './order-invoice-pdf.service';
import { OrderStatus } from '@prisma/client';

const COMPLETED_STATUSES: OrderStatus[] = [
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.PARTIALLY_SHIPPED,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

const CANCELED_STATUSES: OrderStatus[] = [
  OrderStatus.CANCELLED,
  OrderStatus.REFUNDED,
];

function normalizeShippingAddress(raw: any): any {
  if (!raw) return null;
  let src = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      src = parsed && typeof parsed === 'object' ? parsed : { streetAddress: trimmed };
    } catch {
      src = { streetAddress: trimmed };
    }
  }
  if (!src || typeof src !== 'object' || Object.keys(src).length === 0) {
    return null;
  }

  return {
    ...src,
    streetAddress:
      src.streetAddress || src.addressLine1 || src.line1 || src.address || '',
    apartmentSuite:
      src.apartmentSuite || src.addressLine2 || src.line2 || src.apartment || '',
    city: src.city || '',
    state: src.state || '',
    zipCode: src.zipCode || src.postalCode || src.pincode || '',
    country: src.country || 'India',
    phoneNumber: src.phoneNumber || src.phone || '',
  };
}

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
    private orderInvoicePdfService: OrderInvoicePdfService,
  ) {}

  async listOrders(limit = 10, offset = 0) {
    const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 1000);
    const safeOffset = Math.max(Number(offset) || 0, 0);

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        take: safeLimit,
        skip: safeOffset,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          items: {
            select: {
              productName: true,
              quantity: true,
              unitPrice: true,
              totalPrice: true,
            },
          },
          payments: {
            select: { status: true, amount: true, gateway: true, createdAt: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      }),
      this.prisma.order.count(),
    ]);

    const mapped = orders.map((o) => {
      const customerName = o.user
        ? `${o.user.firstName || ''} ${o.user.lastName || ''}`.trim() ||
          o.user.email
        : 'Customer';

      // Read shipping address ONLY from the Order table (no fallback to user profile/saved addresses)
      const shippingAddress = normalizeShippingAddress(o.shippingAddress);

      // Prefer a successful payment record if multiple payment attempts exist
      const effectivePayment =
        o.payments.find((p) => p.status === 'SUCCESS') || o.payments[0] || null;

      return {
        id: o.id,
        orderNumber: o.orderNumber,
        customerName,
        email: o.user?.email,
        subtotal: Number(o.subtotal),
        discount: Number(o.discount),
        tax: Number(o.tax),
        shippingCharge: Number(o.shippingCharge),
        totalAmount: Number(o.totalAmount),
        total: Number(o.totalAmount), // alias
        status: o.status,
        shippingAddress,
        items: o.items,
        paymentStatus: effectivePayment?.status || 'PENDING',
        payment: effectivePayment
          ? {
              status: effectivePayment.status,
              gateway: effectivePayment.gateway,
              amount: Number(effectivePayment.amount),
            }
          : null,
        createdAt: o.createdAt,
      };
    });

    return { orders: mapped, total };
  }

  async getOrderCounts() {
    const since = new Date();
    since.setDate(since.getDate() - 7);

    const [newOrders, completed, canceled, grouped] = await Promise.all([
      this.prisma.order.count({ where: { createdAt: { gte: since } } }),
      this.prisma.order.count({
        where: { status: { in: COMPLETED_STATUSES } },
      }),
      this.prisma.order.count({ where: { status: { in: CANCELED_STATUSES } } }),
      this.prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    const byStatus: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      PARTIALLY_SHIPPED: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
      REFUNDED: 0,
    };
    for (const row of grouped) {
      byStatus[row.status] = row._count._all;
    }

    return { newOrders, completed, canceled, byStatus };
  }

  async generateOrderInvoicePdf(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true, phoneNumber: true },
        },
        items: true,
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!order) {
      throw new NotFoundException(`Order #${orderId} was not found.`);
    }

    // Seller from DB Vendor relation if VendorShipment table/row exists; otherwise fall back cleanly to OBPARK
    let seller = {
      name: process.env.SELLER_LEGAL_NAME || 'OBPARK',
      address: process.env.SELLER_ADDRESS || '',
      city: process.env.SELLER_CITY || '',
      state: process.env.SELLER_STATE || '',
      gstin: process.env.SELLER_GSTIN || '',
    };

    try {
      const shipment = await this.prisma.vendorShipment.findFirst({
        where: { orderId: order.id },
        include: { vendor: true },
      });
      const vendor = shipment?.vendor;
      if (vendor?.businessName) {
        seller = {
          name: vendor.businessName,
          address: vendor.address || seller.address,
          city: vendor.city || seller.city,
          state: vendor.state || seller.state,
          gstin: vendor.gstin || seller.gstin,
        };
      }
    } catch {
      // VendorShipment/Vendor tables may not be migrated in every environment — fall back to OBPARK
    }

    // Fetch live Product gstRate & hsnCode ONLY for legacy OrderItems missing snapshots
    const fallbackProductIds = order.items
      .filter(
        (it) =>
          it.gstRate === null ||
          it.gstRate === undefined ||
          it.hsnCode === null ||
          it.hsnCode === undefined,
      )
      .map((it) => it.productId);
    const prodMap = new Map<string, { gstRate: number; hsnCode: string }>();
    if (fallbackProductIds.length > 0) {
      try {
        const products = await this.prisma.product.findMany({
          where: {
            OR: [
              { id: { in: fallbackProductIds } },
              { productId: { in: fallbackProductIds } },
            ],
          },
          select: { id: true, productId: true, gstRate: true, hsnCode: true },
        });
        for (const p of products) {
          const info = {
            gstRate: p.gstRate !== null && p.gstRate !== undefined ? Number(p.gstRate) : 18,
            hsnCode: p.hsnCode || '',
          };
          prodMap.set(p.id, info);
          prodMap.set(p.productId, info);
        }
      } catch {
        // Default to 18% GST and blank HSN if Product lookup fails
      }
    }

    const addr = normalizeShippingAddress(order.shippingAddress) || {};
    const buyerName =
      `${addr.firstName || ''} ${addr.lastName || ''}`.trim() ||
      addr.fullName ||
      addr.name ||
      `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() ||
      order.user?.email ||
      'Customer';

    const invoiceNumber = `INV-${order.orderNumber.replace(/[^A-Za-z0-9_-]/g, '')}`;
    const latestPayment =
      order.payments?.find((p) => p.status === 'SUCCESS') ||
      order.payments?.[0];

    const buffer = await this.orderInvoicePdfService.generatePdfBuffer({
      orderNumber: order.orderNumber,
      invoiceNumber,
      orderDate: order.createdAt,
      status: order.status,
      paymentStatus: latestPayment?.status || 'PENDING',
      paymentMethod: latestPayment?.paymentMethod || latestPayment?.gateway || null,
      paymentId: latestPayment?.gatewayPaymentId || null,
      paidAt: latestPayment?.paidAt || null,
      couponCode: order.couponCode || null,
      discount: Number(order.discount || 0),
      shippingCharge: Number(order.shippingCharge || 0),
      totalAmount: Number(order.totalAmount || 0),
      seller,
      buyer: {
        name: buyerName,
        email: addr.email || order.user?.email || '',
        phone: addr.phoneNumber || order.user?.phoneNumber || '',
        addressLine: [addr.streetAddress, addr.apartmentSuite].filter(Boolean).join(', '),
        city: addr.city || '',
        state: addr.state || '',
        zipCode: addr.zipCode || '',
        country: addr.country || 'India',
      },
      items: order.items.map((it) => {
        const meta = prodMap.get(it.productId);
        const hasGstRateSnapshot = it.gstRate !== null && it.gstRate !== undefined;
        const hasHsnSnapshot = it.hsnCode !== null && it.hsnCode !== undefined;
        const hasTaxableSnapshot = it.taxableValue !== null && it.taxableValue !== undefined;
        const hasGstAmountSnapshot = it.gstAmount !== null && it.gstAmount !== undefined;
        return {
          productName: it.productName,
          hsnCode: hasHsnSnapshot ? it.hsnCode! : meta?.hsnCode || '',
          quantity: it.quantity,
          unitPrice: Number(it.unitPrice),
          totalPrice: Number(it.totalPrice),
          gstRate: hasGstRateSnapshot ? Number(it.gstRate) : meta?.gstRate ?? 18,
          taxableValue: hasTaxableSnapshot ? Number(it.taxableValue) : undefined,
          gstAmount: hasGstAmountSnapshot ? Number(it.gstAmount) : undefined,
        };
      }),
    });

    return { buffer, fileName: `${invoiceNumber}.pdf` };
  }

  async updateStatus(orderId: string, status: OrderStatus | string) {
    const existing = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    const nextStatus = status as OrderStatus;
    const fulfillmentStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMED,
      OrderStatus.PROCESSING,
      OrderStatus.PARTIALLY_SHIPPED,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
    ];

    // Prevent confirming/fulfilling an unpaid PENDING order without a SUCCESS payment
    const hasPaidPayment = existing.payments.some((p) => p.status === 'SUCCESS');
    if (
      existing.status === OrderStatus.PENDING &&
      fulfillmentStatuses.includes(nextStatus) &&
      Number(existing.totalAmount) > 0 &&
      !hasPaidPayment
    ) {
      const latestPaymentStatus = existing.payments[0]?.status || 'PENDING';
      throw new BadRequestException(
        `Cannot update unpaid order #${existing.orderNumber} to ${nextStatus} while payment status is ${latestPaymentStatus}.`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        ...(nextStatus === OrderStatus.DELIVERED
          ? { deliveredAt: existing.deliveredAt ?? new Date() }
          : {}),
      },
    });

    if (
      nextStatus === OrderStatus.CONFIRMED ||
      nextStatus === OrderStatus.PROCESSING
    ) {
      this.processOrderFulfillment(orderId).catch((err) => {
        this.logger.error(
          `Error processing vendor fulfillment for order ${orderId}: ${err.message}`,
          err.stack,
        );
      });
    }

    return updated;
  }

  async confirmCodPayment(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        payments: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!order) {
      throw new NotFoundException(`Order ${orderId} not found`);
    }

    const codPayment = order.payments.find((p) => p.gateway === 'COD');
    if (!codPayment) {
      throw new BadRequestException(
        `Order #${order.orderNumber} is not a Cash on Delivery order.`,
      );
    }

    if (codPayment.status === 'SUCCESS') {
      return {
        payment: codPayment,
        alreadyConfirmed: true,
        message: 'COD payment is already confirmed.',
      };
    }

    const updated = await this.prisma.payment.update({
      where: { id: codPayment.id },
      data: {
        status: 'SUCCESS',
        paidAt: codPayment.paidAt ?? new Date(),
      },
    });

    return {
      payment: updated,
      alreadyConfirmed: false,
      message: `COD payment confirmed for order #${order.orderNumber}.`,
    };
  }

  /**
   * Decomposes order items by vendorId, creates isolated VendorShipments,
   * and triggers automated Hostinger SMTP emails with single-use magic links.
   */
  async processOrderFulfillment(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        user: true,
        shipments: true,
      },
    });
    if (!order) return;

    // Idempotency: skip if shipments have already been partitioned
    if (order.shipments && order.shipments.length > 0) {
      return;
    }

    // Resolve products and their assigned vendors
    const productIds = order.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: {
        OR: [{ id: { in: productIds } }, { productId: { in: productIds } }],
      },
      include: { vendor: true },
    });

    const productVendorMap = new Map<string, any>();
    for (const p of products) {
      productVendorMap.set(p.id, p);
      productVendorMap.set(p.productId, p);
    }

    const vendorItemsMap = new Map<string, any[]>();
    for (const item of order.items) {
      const prod = productVendorMap.get(item.productId);
      const vendorId = prod?.vendorId || 'obpark-internal';
      if (!vendorItemsMap.has(vendorId)) {
        vendorItemsMap.set(vendorId, []);
      }
      vendorItemsMap.get(vendorId)!.push({
        productId: item.productId,
        name: item.productName,
        sku: prod?.productId || 'OB-SKU',
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
      });
    }

    // Parse shipping address
    const rawAddress: any = order.shippingAddress || {};
    const customer = {
      name:
        `${order.user?.firstName || ''} ${order.user?.lastName || ''}`.trim() ||
        order.user?.email ||
        'Valued Customer',
      phone:
        rawAddress.phone ||
        rawAddress.phoneNumber ||
        order.user?.phoneNumber ||
        '—',
      streetAddress:
        rawAddress.streetAddress || rawAddress.address || 'Address on file',
      city: rawAddress.city || '—',
      state: rawAddress.state || '—',
      postalCode: rawAddress.zipCode || rawAddress.postalCode || '—',
    };

    // Partition and create shipments per vendor
    for (const [vendorId, items] of vendorItemsMap.entries()) {
      if (vendorId === 'obpark-internal') {
        // Internal product handled directly by central operations
        continue;
      }

      const vendor = await this.prisma.vendor.findUnique({
        where: { id: vendorId },
      });
      if (!vendor || !vendor.isActive) continue;

      const subtotal = items.reduce((sum, it) => sum + it.totalPrice, 0);
      let shipment;
      try {
        shipment = await this.prisma.vendorShipment.create({
          data: {
            orderId: order.id,
            vendorId: vendor.id,
            items: items,
            subtotal: subtotal,
            status: 'PENDING',
          },
        });
      } catch (err: any) {
        if (err.code === 'P2002') {
          this.logger.warn(
            `Shipment already created concurrently for Order ${order.id} and Vendor ${vendor.id}, skipping duplicate.`,
          );
          continue;
        }
        throw err;
      }

      this.logger.log(
        `Created VendorShipment ${shipment.id} for Vendor ${vendor.businessName} on Order ${order.orderNumber}`,
      );

      // Fire outbound HTML packing slip email via Hostinger SMTP
      await this.mailService
        .sendVendorDispatchAlert({
          vendorEmail: vendor.email,
          vendorName: vendor.businessName,
          orderNumber: order.orderNumber,
          shipmentId: shipment.id,
          dispatchToken: shipment.dispatchToken,
          subtotal: subtotal,
          items: items,
          customer,
        })
        .catch((err) => {
          this.logger.error(
            `Failed to send dispatch email to ${vendor.email}: ${err.message}`,
          );
        });
    }
  }
}
