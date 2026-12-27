import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { OrderStatus } from '@prisma/client';

const PRODUCT_SAFE_SELECT = {
  id: true,
  productId: true,
  productHeading: true,
  productName: true,
  title: true,
  brand: true,
  productDescription: true,
  longDescription: true,
  productFeatures: true,
  productCost: true,
  price: true,
  platformCharges: true,
  discountCoupon: true,
  currencySymbol: true,
  taxCode: true,
  gst: true,
  gstRate: true,
  hsnCode: true,
  imagePath: true,
  images: true,
  galleryImages: true,
  discountText: true,
  productRating: true,
  averageRating: true,
  totalReviewsCount: true,
  boughtPastMonthText: true,
  soldLastWeekText: true,
  categoryId: true,
  attributes: true,
  aboutSections: true,
  shippingInformation: true,
  shippingBadges: true,
  reviewsBreakdown: true,
  createdAt: true,
  updatedAt: true,
} as const;

const PAID_STATUSES: OrderStatus[] = [
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.PARTIALLY_SHIPPED,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
];

export interface CreateProductDto {
  productId?: string;
  productName?: string;
  name?: string;
  productHeading?: string;
  title?: string;
  brand?: string;
  productDescription?: string;
  description?: string;
  longDescription?: string;
  productFeatures?: string[] | string;
  productCost?: number;
  basePrice?: number;
  price?: number;
  platformCharges?: number;
  discountCoupon?: string;
  currencySymbol?: string;
  taxCode?: string;
  hsnCode?: string;
  gstRate?: number;
  gst?: number;
  imagePath?: string;
  images?: string[];
  galleryImages?: string[];
  discountText?: string;
  productRating?: number;
  totalReviewsCount?: number;
  boughtPastMonthText?: string;
  soldLastWeekText?: string;
  categoryId: string;
  attributes?: any;
  aboutSections?: any;
  shippingInformation?: string;
  shippingBadges?: string[];
  reviewsBreakdown?: any;
  vendorId?: string;
}

export interface UpdateProductDto extends Partial<CreateProductDto> {}

@Injectable()
export class AdminService {
  private cachedCuratedTaxes: any[] | null = null;

  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  async getDashboardStats() {
    const since = new Date();
    since.setDate(since.getDate() - 7);

    const [
      revenueAgg,
      totalOrders,
      pendingOrders,
      canceledOrders,
      totalUsers,
      totalProducts,
      recentOrdersRaw,
      paidOrdersForStates,
      topOrderItems,
      recentMessagesRaw,
      totalMessagesCount,
      partnerRequestsCount,
    ] = await Promise.all([
      this.prisma.order.aggregate({
        where: { createdAt: { gte: since }, status: { in: PAID_STATUSES } },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.count({ where: { createdAt: { gte: since } } }),
      this.prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      this.prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      this.prisma.users.count(),
      this.prisma.product.count(),
      this.prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          totalAmount: true,
          status: true,
          createdAt: true,
          orderNumber: true,
        },
      }),
      this.prisma.order.findMany({
        where: { createdAt: { gte: since }, status: { in: PAID_STATUSES } },
        select: { shippingAddress: true, totalAmount: true },
      }),
      this.prisma.orderItem.groupBy({
        by: ['productId', 'productName'],
        _sum: { quantity: true },
        _avg: { unitPrice: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 4,
      }),
      this.prisma.messages.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          email: true,
          message: true,
          createdAt: true,
        },
      }),
      this.prisma.messages.count(),
      this.prisma.messages.count({
        where: { message: { startsWith: '[PARTNER REQUEST]' } },
      }),
    ]);

    let bestSelling = topOrderItems.map((item) => ({
      id: item.productId,
      name: item.productName,
      orders: item._sum?.quantity ?? 0,
      inStock: true,
      price: Number(item._avg?.unitPrice ?? 0),
    }));

    if (bestSelling.length === 0) {
      const fallbackProducts = await this.prisma.product.findMany({
        take: 4,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          productName: true,
          price: true,
        },
      });
      bestSelling = fallbackProducts.map((p) => ({
        id: p.id,
        name: p.productName,
        orders: 0,
        inStock: true,
        price: Number(p.price),
      }));
    }

    const stateTotals = new Map<string, number>();
    for (const order of paidOrdersForStates) {
      const addr = order.shippingAddress as Record<string, unknown> | null;
      const rawState =
        addr && typeof addr.state === 'string' ? addr.state.trim() : '';
      if (!rawState) continue;
      stateTotals.set(
        rawState,
        (stateTotals.get(rawState) ?? 0) + Number(order.totalAmount),
      );
    }
    const salesByState = Array.from(stateTotals.entries())
      .map(([state, total]) => ({ state, total }))
      .sort((a, b) => b.total - a.total);

    return {
      totalRevenue: Number(revenueAgg._sum?.totalAmount ?? 0),
      totalOrders,
      pendingOrders,
      canceledOrders,
      totalUsers,
      totalProducts,
      stockProducts: totalProducts,
      outOfStockProducts: 0,
      recentOrders: recentOrdersRaw.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        total: Number(o.totalAmount),
        status: o.status,
        createdAt: o.createdAt,
      })),
      salesByState,
      bestSelling,
      partnerRequestsCount,
      contactMessagesCount: Math.max(0, totalMessagesCount - partnerRequestsCount),
      recentInquiries: recentMessagesRaw.map((m) => ({
        id: m.id,
        type: m.message.startsWith('[PARTNER REQUEST]') ? 'PARTNER' : 'CONTACT',
        name: m.name,
        email: m.email,
        preview: m.message.replace(/^\[PARTNER REQUEST\]\n?/, '').slice(0, 140),
        createdAt: m.createdAt,
      })),
    };
  }

  async getTaxes(search?: string, code?: string) {
    // 1. If searching, query dynamically with limit 50 for instantaneous response
    if (search && search.trim()) {
      const q = search.trim();
      const taxes = await this.prisma.taxMaster.findMany({
        where: {
          OR: [
            { code: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 50,
        orderBy: { code: 'asc' },
      });
      return taxes.map((t) => ({
        code: t.code,
        description: t.description,
        type: t.type,
        gstRate: Number(t.gstRate),
      }));
    }

    // 2. Return cached curated taxes if available and no special code requested
    if (
      !code &&
      this.cachedCuratedTaxes &&
      this.cachedCuratedTaxes.length > 0
    ) {
      return this.cachedCuratedTaxes;
    }

    // 3. Curated priority codes for automotive, mobility, accessories, EV, and services
    const priorityCodes = [
      '8708',
      '8714',
      '8703',
      '8504',
      '8715',
      '3402',
      '3405',
      '3926',
      '8512',
      '8507',
      '4011',
      '4012',
      '4013',
      '2710',
      '8421',
      '8511',
      '8527',
      '7318',
      '9968',
      '9983',
      '9987',
      '9972',
    ];

    const codesToFetch =
      code && !priorityCodes.includes(code)
        ? [code, ...priorityCodes]
        : priorityCodes;

    const taxes = await this.prisma.taxMaster.findMany({
      where: {
        OR: [
          { code: { in: codesToFetch } },
          { code: { startsWith: '87' } }, // other motor vehicle codes
        ],
      },
      take: 60,
      orderBy: { code: 'asc' },
    });

    const mapped = taxes.map((t) => ({
      code: t.code,
      description: t.description,
      type: t.type,
      gstRate: Number(t.gstRate),
    }));

    if (!code) {
      this.cachedCuratedTaxes = mapped;
    }

    return mapped;
  }

  async listProducts(search?: string, limit = 20, page = 1) {
    const where = search
      ? {
          OR: [
            { productName: { contains: search, mode: 'insensitive' as const } },
            { productId: { contains: search, mode: 'insensitive' as const } },
            {
              productHeading: {
                contains: search,
                mode: 'insensitive' as const,
              },
            },
            { brand: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit),
        orderBy: { createdAt: 'desc' },
        select: {
          ...PRODUCT_SAFE_SELECT,
          category: { select: { id: true, categoryName: true, slug: true } },
          tax: true,
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const mapped = products.map((p) => ({
      ...p,
      name: p.productName || p.title || 'Untitled Product',
      sku: p.productId,
      basePrice: Number(p.productCost || 0),
      price: Number(p.price || 0),
      gstRate:
        p.gstRate !== null && p.gstRate !== undefined
          ? Number(p.gstRate)
          : p.tax?.gstRate
            ? Number(p.tax.gstRate)
            : 18,
      gst: p.gst !== null && p.gst !== undefined ? Number(p.gst) : undefined,
      description: p.productDescription || p.longDescription || '',
      category: p.category
        ? {
            id: p.category.id,
            name: p.category.categoryName,
            categoryName: p.category.categoryName,
            slug: p.category.slug,
          }
        : {
            id: p.categoryId || '',
            name: 'General',
            categoryName: 'General',
            slug: 'general',
          },
      vendor: undefined,
    }));

    return { products: mapped, total };
  }

  async getProductById(id: string) {
    const product = await this.prisma.product.findFirst({
      where: {
        OR: [{ id }, { productId: id }],
      },
      select: {
        ...PRODUCT_SAFE_SELECT,
        category: true,
        tax: true,
      },
    });

    if (!product) throw new NotFoundException('Product not found');

    return {
      ...product,
      name: product.productName,
      sku: product.productId,
      basePrice: Number(product.productCost),
      price: Number(product.price),
      gstRate:
        product.gstRate !== null && product.gstRate !== undefined
          ? Number(product.gstRate)
          : product.tax?.gstRate
            ? Number(product.tax.gstRate)
            : 18,
      gst:
        product.gst !== null && product.gst !== undefined
          ? Number(product.gst)
          : undefined,
      category: {
        id: product.category.id,
        name: product.category.categoryName,
        categoryName: product.category.categoryName,
        slug: product.category.slug,
      },
    };
  }

  async createProduct(dto: CreateProductDto) {
    const productName = (dto.productName || dto.name || dto.title || '').trim();
    if (!productName) {
      throw new BadRequestException('productName is required');
    }

    if (!dto.categoryId) {
      throw new BadRequestException('categoryId is required');
    }

    // Verify category exists
    const categoryExists = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });
    if (!categoryExists) {
      throw new BadRequestException(
        `Category with id ${dto.categoryId} not found`,
      );
    }

    // Verify vendor if assigned
    if (dto.vendorId) {
      const vendorExists = await this.prisma.vendor.findUnique({
        where: { id: dto.vendorId },
      });
      if (!vendorExists) {
        throw new BadRequestException(
          `Vendor with id ${dto.vendorId} not found`,
        );
      }
    }

    // Tax calculation
    const rawHsn = (dto.hsnCode || dto.taxCode || '').trim() || null;
    let validTaxCode: string | null = null;
    let taxMasterGstRate: number | null = null;

    if (rawHsn) {
      const taxRecord = await this.prisma.taxMaster.findUnique({
        where: { code: rawHsn },
      });
      if (taxRecord) {
        validTaxCode = taxRecord.code;
        taxMasterGstRate = Number(taxRecord.gstRate);
      }
    }

    // Explicit dto.gstRate has highest priority; next is TaxMaster; fallback is 18
    const gstRate =
      dto.gstRate !== undefined && dto.gstRate !== null
        ? Number(dto.gstRate)
        : taxMasterGstRate !== null
          ? taxMasterGstRate
          : 18;

    const baseCost = Number(dto.productCost ?? dto.basePrice ?? 0);
    const gstAmount =
      dto.gst !== undefined && dto.gst !== null
        ? Number(dto.gst)
        : Number(((baseCost * gstRate) / 100).toFixed(2));

    const finalPrice = dto.price
      ? Number(dto.price)
      : Number((baseCost + gstAmount).toFixed(2));

    // Normalize 4-pill feature highlights (supports ;, newline, and single comma-joined strings)
    const features = this.normalizeFeatures(dto.productFeatures);

    // Images
    const imageList =
      dto.images && dto.images.length > 0
        ? dto.images
        : dto.galleryImages && dto.galleryImages.length > 0
          ? dto.galleryImages
          : [];
    const primaryImage =
      dto.imagePath || (imageList.length > 0 ? imageList[0] : null);

    // Generate clean kebab-case slug productId matching seeded OBPARK products
    const productId = await this.resolveUniqueProductId(
      dto.productId,
      productName,
    );

    const brand = (dto.brand || 'OBPARK').trim() || 'OBPARK';
    const shortDesc = (dto.productDescription || dto.description || '').trim();
    const longDesc = (dto.longDescription || '').trim();
    const resolvedShortDesc =
      shortDesc || (longDesc ? longDesc.slice(0, 220) : '');
    const resolvedLongDesc = longDesc || shortDesc;
    const resolvedHeading =
      (dto.productHeading || '').trim() ||
      (brand.toUpperCase() !== 'OBPARK'
        ? `${brand} ${productName}`
        : `Premium ${productName}`);
    const rating =
      dto.productRating !== undefined &&
      dto.productRating !== null &&
      !Number.isNaN(Number(dto.productRating))
        ? Math.min(5, Math.max(0, Number(dto.productRating)))
        : 4.5;

    const created = await this.prisma.product.create({
      data: {
        productId,
        productName,
        title: (dto.title || productName).trim(),
        productHeading: resolvedHeading,
        brand,
        productDescription: resolvedShortDesc || null,
        longDescription: resolvedLongDesc || null,
        productFeatures: features,
        productCost: baseCost,
        price: finalPrice,
        platformCharges: dto.platformCharges ? Number(dto.platformCharges) : 0,
        discountCoupon: dto.discountCoupon?.trim() || null,
        currencySymbol: dto.currencySymbol || '₹',
        taxCode: validTaxCode,
        hsnCode: rawHsn,
        gst: gstAmount,
        gstRate,
        imagePath: primaryImage,
        images: imageList,
        galleryImages: imageList,
        discountText: dto.discountText?.trim() || null,
        productRating: rating,
        averageRating: rating,
        totalReviewsCount: dto.totalReviewsCount ?? 0,
        boughtPastMonthText: dto.boughtPastMonthText || null,
        soldLastWeekText: dto.soldLastWeekText || null,
        categoryId: dto.categoryId,
        shippingInformation:
          dto.shippingInformation?.trim() ||
          'Free delivery, depends on PIN code',
        shippingBadges: dto.shippingBadges || [],
        attributes: dto.attributes || null,
        aboutSections: dto.aboutSections || null,
        reviewsBreakdown: dto.reviewsBreakdown || null,
        ...(dto.vendorId ? { vendorId: dto.vendorId } : {}),
      },
      select: {
        ...PRODUCT_SAFE_SELECT,
        category: { select: { id: true, categoryName: true, slug: true } },
        tax: true,
      },
    });

    return {
      ...created,
      name: created.productName,
      sku: created.productId,
      basePrice: Number(created.productCost),
      price: Number(created.price),
      category: {
        id: created.category.id,
        name: created.category.categoryName,
        categoryName: created.category.categoryName,
      },
    };
  }

  normalizeFeatures(raw?: string[] | string): string[] {
    if (!raw) return [];
    const initialList = Array.isArray(raw) ? raw : raw.split(/[;\n]+/);

    const expanded: string[] = [];
    for (const entry of initialList) {
      const cleaned = String(entry || '').trim();
      if (!cleaned) continue;
      // Split comma-separated feature strings (e.g. when user entered "A, B, C, D")
      if (cleaned.includes(',') && initialList.length <= 2) {
        for (const part of cleaned.split(',')) {
          const p = part.trim();
          if (p) expanded.push(p);
        }
      } else {
        expanded.push(cleaned);
      }
    }
    return Array.from(new Set(expanded));
  }

  private async resolveUniqueProductId(
    requestedId: string | undefined,
    productName: string,
  ): Promise<string> {
    const raw = (requestedId || '').trim();
    const baseSlug =
      raw ||
      productName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 64) ||
      `ob-${Date.now().toString().slice(-6)}`;

    const existing = await this.prisma.product.findUnique({
      where: { productId: baseSlug },
      select: { id: true },
    });
    if (!existing) return baseSlug;

    return `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  async updateProduct(id: string, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { productId: id }] },
      select: { id: true, productId: true, productCost: true, gstRate: true, hsnCode: true, images: true },
    });
    if (!existing) throw new NotFoundException('Product not found');

    const data: any = {};

    if (dto.productId !== undefined && dto.productId.trim() !== '') {
      data.productId = dto.productId.trim();
    }
    if (dto.productName || dto.name) {
      data.productName = (dto.productName || dto.name || '').trim();
      data.title = (dto.title || data.productName).trim();
    }
    if (dto.productHeading !== undefined)
      data.productHeading = dto.productHeading.trim() || null;
    if (dto.brand !== undefined) data.brand = dto.brand.trim() || 'OBPARK';
    if (dto.productDescription !== undefined || dto.description !== undefined) {
      data.productDescription =
        (dto.productDescription ?? dto.description ?? '').trim() || null;
    }
    if (dto.longDescription !== undefined)
      data.longDescription = dto.longDescription.trim() || null;

    if (dto.productFeatures !== undefined) {
      data.productFeatures = this.normalizeFeatures(dto.productFeatures);
    }

    if (dto.productRating !== undefined && dto.productRating !== null) {
      const rating = Math.min(5, Math.max(0, Number(dto.productRating)));
      if (!Number.isNaN(rating)) {
        data.productRating = rating;
        data.averageRating = rating;
      }
    }
    if (dto.totalReviewsCount !== undefined) {
      data.totalReviewsCount = Number(dto.totalReviewsCount) || 0;
    }

    if (dto.categoryId) {
      data.categoryId = dto.categoryId;
    }

    // Pricing & Tax updates
    const rawHsn =
      dto.hsnCode !== undefined
        ? dto.hsnCode.trim() || null
        : dto.taxCode !== undefined
          ? dto.taxCode.trim() || null
          : existing.hsnCode;
    data.hsnCode = rawHsn;

    let validTaxCode: string | null = null;
    let taxMasterGstRate: number | null = null;
    if (rawHsn) {
      const taxRecord = await this.prisma.taxMaster.findUnique({
        where: { code: rawHsn },
      });
      if (taxRecord) {
        validTaxCode = taxRecord.code;
        taxMasterGstRate = Number(taxRecord.gstRate);
      }
    }
    data.taxCode = validTaxCode;

    let gstRate = Number(existing.gstRate ?? 18);
    if (dto.gstRate !== undefined && dto.gstRate !== null) {
      gstRate = Number(dto.gstRate);
    } else if (taxMasterGstRate !== null && rawHsn !== existing.hsnCode) {
      gstRate = taxMasterGstRate;
    }
    data.gstRate = gstRate;

    const baseCost =
      dto.productCost !== undefined || dto.basePrice !== undefined
        ? Number(dto.productCost ?? dto.basePrice)
        : Number(existing.productCost);

    if (dto.productCost !== undefined || dto.basePrice !== undefined) {
      data.productCost = baseCost;
    }

    const gstAmount =
      dto.gst !== undefined && dto.gst !== null
        ? Number(dto.gst)
        : Number(((baseCost * gstRate) / 100).toFixed(2));
    data.gst = gstAmount;

    if (dto.price !== undefined && dto.price !== null) {
      data.price = Number(dto.price);
    } else if (dto.productCost !== undefined || dto.gstRate !== undefined) {
      data.price = Number((baseCost + gstAmount).toFixed(2));
    }

    if (dto.platformCharges !== undefined)
      data.platformCharges = Number(dto.platformCharges);
    if (dto.discountCoupon !== undefined)
      data.discountCoupon = dto.discountCoupon;
    if (dto.currencySymbol !== undefined)
      data.currencySymbol = dto.currencySymbol;

    if (dto.images !== undefined || dto.galleryImages !== undefined) {
      const imgList = dto.images ?? dto.galleryImages ?? [];
      data.images = imgList;
      data.galleryImages = imgList;
      if (dto.imagePath === undefined && imgList.length > 0) {
        data.imagePath = imgList[0];
      }
    }

    if (dto.imagePath !== undefined) data.imagePath = dto.imagePath;
    if (dto.discountText !== undefined) data.discountText = dto.discountText;
    if (dto.shippingInformation !== undefined)
      data.shippingInformation = dto.shippingInformation;
    if (dto.attributes !== undefined) data.attributes = dto.attributes;

    if (dto.vendorId) {
      const vendorExists = await this.prisma.vendor.findUnique({
        where: { id: dto.vendorId },
      });
      if (!vendorExists) {
        throw new BadRequestException(
          `Vendor with id ${dto.vendorId} not found`,
        );
      }
      data.vendorId = dto.vendorId;
    }

    if (dto.images && Array.isArray(dto.images) && existing.images) {
      this.storageService.diffAndDeleteImages(existing.images, dto.images);
    }

    const updated = await this.prisma.product.update({
      where: { id: existing.id },
      data,
      select: {
        ...PRODUCT_SAFE_SELECT,
        category: { select: { id: true, categoryName: true, slug: true } },
        tax: true,
      },
    });

    return {
      ...updated,
      name: updated.productName,
      sku: updated.productId,
      basePrice: Number(updated.productCost),
      price: Number(updated.price),
      category: {
        id: updated.category.id,
        name: updated.category.categoryName,
        categoryName: updated.category.categoryName,
      },
    };
  }

  async deleteProduct(id: string) {
    const existing = await this.prisma.product.findFirst({
      where: { OR: [{ id }, { productId: id }] },
      select: { id: true, productId: true, images: true },
    });
    if (!existing) throw new NotFoundException('Product not found');

    // Clean up product images and directory from storage
    if (existing.productId) {
      this.storageService.deleteProductFolder(existing.productId);
    }
    if (existing.id && existing.id !== existing.productId) {
      this.storageService.deleteProductFolder(existing.id);
    }
    if (existing.images && existing.images.length > 0) {
      for (const img of existing.images) {
        this.storageService.deleteFile(img);
      }
    }

    await this.prisma.product.delete({
      where: { id: existing.id },
    });
    return { success: true };
  }

  async archiveProduct(id: string) {
    return this.deleteProduct(id);
  }

  async getInquiries() {
    const [messages, investorRequests, newsletterSubscriptions] =
      await Promise.all([
        this.prisma.messages.findMany({
          orderBy: { createdAt: 'desc' },
          take: 200,
        }),
        this.prisma.investorRequest.findMany({
          orderBy: { createdAt: 'desc' },
          take: 200,
        }),
        this.prisma.newsletterSubscription.findMany({
          orderBy: { createdAt: 'desc' },
          take: 500,
        }),
      ]);

    const partnerRequests = messages.filter((m) =>
      m.message.startsWith('[PARTNER REQUEST]'),
    );
    const contactMessages = messages.filter(
      (m) => !m.message.startsWith('[PARTNER REQUEST]'),
    );

    return {
      partnerRequests,
      contactMessages,
      investorRequests,
      newsletterSubscriptions,
    };
  }
}
