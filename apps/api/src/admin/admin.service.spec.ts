import { AdminService } from './admin.service';

describe('AdminService (Product Storefront Format Parity)', () => {
  let service: AdminService;
  let prisma: any;
  let storageService: any;

  beforeEach(() => {
    prisma = {
      category: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'cat-1',
          categoryName: 'Bike Shop',
          slug: 'bike-shop',
        }),
      },
      vendor: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      taxMaster: {
        findUnique: jest.fn().mockResolvedValue(null),
      },
      product: {
        findUnique: jest.fn().mockResolvedValue(null),
        findFirst: jest.fn(),
        create: jest.fn().mockImplementation(async ({ data }) => ({
          id: 'prod-uuid-1',
          ...data,
          category: {
            id: 'cat-1',
            categoryName: 'Bike Shop',
            slug: 'bike-shop',
          },
          tax: null,
          vendor: null,
        })),
        update: jest.fn().mockImplementation(async ({ data }) => ({
          id: 'prod-uuid-1',
          productId: 'OB-565653',
          productName: 'Motorcycle Gear Shifter',
          productCost: 110,
          price: 129.8,
          ...data,
          category: {
            id: 'cat-1',
            categoryName: 'Bike Shop',
            slug: 'bike-shop',
          },
          tax: null,
          vendor: null,
        })),
      },
    };
    storageService = {
      diffAndDeleteImages: jest.fn(),
      deleteProductFolder: jest.fn(),
      deleteFile: jest.fn(),
    };

    service = new AdminService(prisma, storageService);
  });

  it('splits single comma-joined feature string into 4 separate pills', () => {
    const result = service.normalizeFeatures([
      'Shoe Protection, Durable Rubber Material, Anti-Slip Grip, Universal Fit',
    ]);
    expect(result).toEqual([
      'Shoe Protection',
      'Durable Rubber Material',
      'Anti-Slip Grip',
      'Universal Fit',
    ]);
  });

  it('splits semicolon and newline separated features cleanly', () => {
    const result = service.normalizeFeatures(
      'Hydrophobic shine; UV resistance\nLong lasting; Hydrophobic shine',
    );
    expect(result).toEqual([
      'Hydrophobic shine',
      'UV resistance',
      'Long lasting',
    ]);
  });

  it('creates product matching seeded OBPARK format defaults (slug, heading, rating, 4 pills, descriptions)', async () => {
    const created = await service.createProduct({
      productName: 'Motorcycle Gear Shifter',
      productCost: 110,
      categoryId: 'cat-1',
      productDescription: 'Protect your footwear from gear shift scuffs.',
      productFeatures: [
        'Shoe Protection, Durable Rubber Material, Anti-Slip Grip, Universal Fit',
      ],
      images: ['/uploads/products/motorcycle-gear-shifter/p-1.jpg'],
    });

    const createData = prisma.product.create.mock.calls[0][0].data;
    expect(createData.productId).toBe('motorcycle-gear-shifter');
    expect(createData.productHeading).toBe('Premium Motorcycle Gear Shifter');
    expect(createData.productRating).toBe(4.5);
    expect(createData.averageRating).toBe(4.5);
    expect(createData.longDescription).toBe(
      'Protect your footwear from gear shift scuffs.',
    );
    expect(createData.productFeatures).toEqual([
      'Shoe Protection',
      'Durable Rubber Material',
      'Anti-Slip Grip',
      'Universal Fit',
    ]);
    expect(createData.price).toBe(129.8);
    expect(created.sku).toBe('motorcycle-gear-shifter');
  });

  it('normalizes legacy comma-joined features when updating an existing product', async () => {
    prisma.product.findFirst.mockResolvedValue({
      id: 'prod-uuid-1',
      productId: 'OB-565653',
      productName: 'Motorcycle Gear Shifter',
      productCost: 110,
      gstRate: 18,
      hsnCode: null,
      images: [],
    });

    await service.updateProduct('prod-uuid-1', {
      productFeatures: [
        'Shoe Protection, Durable Rubber Material, Anti-Slip Grip, Universal Fit',
      ],
      productRating: 4.6,
    });

    const updateData = prisma.product.update.mock.calls[0][0].data;
    expect(updateData.productFeatures).toEqual([
      'Shoe Protection',
      'Durable Rubber Material',
      'Anti-Slip Grip',
      'Universal Fit',
    ]);
    expect(updateData.productRating).toBe(4.6);
    expect(updateData.averageRating).toBe(4.6);
  });
});
