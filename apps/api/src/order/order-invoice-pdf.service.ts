import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';

export interface OrderInvoiceSeller {
  name: string;
  address?: string;
  city?: string;
  state?: string;
  gstin?: string;
}

export interface OrderInvoiceBuyer {
  name: string;
  email?: string;
  phone?: string;
  addressLine?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface OrderInvoiceItem {
  productName: string;
  hsnCode?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  gstRate: number;
  taxableValue?: number;
  gstAmount?: number;
}

export interface OrderInvoiceData {
  orderNumber: string;
  invoiceNumber: string;
  orderDate: Date | string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  paymentId?: string | null;
  paidAt?: Date | string | null;
  couponCode?: string | null;
  discount: number;
  shippingCharge: number;
  totalAmount: number;
  seller: OrderInvoiceSeller;
  buyer: OrderInvoiceBuyer;
  items: OrderInvoiceItem[];
}

function round2(n: number): number {
  return +Number(n || 0).toFixed(2);
}

function formatInr(n: number): string {
  return `Rs. ${round2(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function numberToIndianWords(num: number): string {
  const n = Math.round(Math.max(0, num));
  if (n === 0) return 'Zero Rupees Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety',
  ];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    const t = Math.floor(x / 10);
    const o = x % 10;
    return `${tens[t]}${o ? ' ' + ones[o] : ''}`;
  };

  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && rem ? ' ' : ''}${rem ? twoDigits(rem) : ''}`;
  };

  let rem = n;
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;
  const rest = rem;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `${parts.join(' ')} Rupees Only`;
}

@Injectable()
export class OrderInvoicePdfService {
  async generatePdfBuffer(data: OrderInvoiceData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 40 });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width - 80;
      const startX = 40;

      const sellerState = (data.seller.state || '').trim().toLowerCase();
      const buyerState = (data.buyer.state || '').trim().toLowerCase();
      const taxMode: 'CGST_SGST' | 'IGST' | 'GST' =
        sellerState && buyerState
          ? sellerState === buyerState
            ? 'CGST_SGST'
            : 'IGST'
          : 'GST';

      // Header bar
      doc.rect(startX, 36, pageWidth, 64).fill('#074139');
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(20)
        .text('TAX INVOICE', startX + 16, 48);
      doc
        .fillColor('#AFE5CC')
        .font('Helvetica')
        .fontSize(9)
        .text('GST Inclusive Supply  |  Original for Recipient', startX + 16, 74);

      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text(data.seller.name || 'OBPARK', startX, 50, {
          width: pageWidth - 16,
          align: 'right',
        });
      doc
        .fillColor('#AFE5CC')
        .font('Helvetica')
        .fontSize(8.5)
        .text(
          `Invoice #: ${data.invoiceNumber}   |   Order #: ${data.orderNumber}`,
          startX,
          68,
          { width: pageWidth - 16, align: 'right' },
        );
      doc.text(
        `Date: ${new Date(data.orderDate).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })}`,
        startX,
        80,
        { width: pageWidth - 16, align: 'right' },
      );

      // Seller & Buyer info boxes
      let y = 114;
      const boxWidth = (pageWidth - 16) / 2;

      doc
        .roundedRect(startX, y, boxWidth, 92, 6)
        .lineWidth(0.75)
        .strokeColor('#CBD5E1')
        .stroke();
      doc
        .roundedRect(startX + boxWidth + 16, y, boxWidth, 92, 6)
        .strokeColor('#CBD5E1')
        .stroke();

      doc
        .fillColor('#074139')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('SOLD BY (SELLER)', startX + 10, y + 10);
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(data.seller.name || 'OBPARK', startX + 10, y + 24, {
          width: boxWidth - 20,
        });
      doc.fillColor('#475569').font('Helvetica').fontSize(8.2);
      const sellerLines = [
        [data.seller.address, data.seller.city, data.seller.state]
          .filter(Boolean)
          .join(', '),
        data.seller.gstin ? `GSTIN: ${data.seller.gstin}` : 'GSTIN: Not Provided',
        data.seller.state ? `Place of Supply (Seller): ${data.seller.state}` : '',
      ].filter(Boolean);
      doc.text(sellerLines.join('\n'), startX + 10, y + 39, {
        width: boxWidth - 20,
        lineGap: 2,
      });

      const bx = startX + boxWidth + 16;
      doc
        .fillColor('#074139')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('BILL TO / SHIP TO (BUYER)', bx + 10, y + 10);
      doc
        .fillColor('#0F172A')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(data.buyer.name || 'Customer', bx + 10, y + 24, {
          width: boxWidth - 20,
        });
      doc.fillColor('#475569').font('Helvetica').fontSize(8.2);
      const buyerLines = [
        data.buyer.addressLine || '',
        [data.buyer.city, data.buyer.state, data.buyer.zipCode]
          .filter(Boolean)
          .join(', '),
        data.buyer.phone ? `Phone: ${data.buyer.phone}` : '',
        data.buyer.email ? `Email: ${data.buyer.email}` : '',
      ].filter(Boolean);
      doc.text(buyerLines.join('\n'), bx + 10, y + 39, {
        width: boxWidth - 20,
        lineGap: 2,
      });

      // Payment meta strip
      y = 218;
      doc.roundedRect(startX, y, pageWidth, 24, 4).fill('#F1F5F9');
      doc
        .fillColor('#334155')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text(
          `Order Status: ${data.status}    |    Payment: ${data.paymentStatus}${
            data.paymentMethod ? ` (${data.paymentMethod})` : ''
          }${data.paymentId ? `    |    Txn ID: ${data.paymentId}` : ''}`,
          startX + 10,
          y + 8,
          { width: pageWidth - 20 },
        );

      // Items table header
      y = 256;
      const cols = {
        idx: { x: startX + 6, w: 20 },
        desc: { x: startX + 28, w: 162 },
        hsn: { x: startX + 192, w: 48 },
        qty: { x: startX + 242, w: 26 },
        taxable: { x: startX + 270, w: 62 },
        rate: { x: startX + 334, w: 36 },
        tax: { x: startX + 372, w: 68 },
        total: { x: startX + 442, w: 67 },
      };

      doc.rect(startX, y, pageWidth, 22).fill('#074139');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(7.5);
      doc.text('#', cols.idx.x, y + 7, { width: cols.idx.w });
      doc.text('PRODUCT DESCRIPTION', cols.desc.x, y + 7, { width: cols.desc.w });
      doc.text('HSN', cols.hsn.x, y + 7, { width: cols.hsn.w });
      doc.text('QTY', cols.qty.x, y + 7, { width: cols.qty.w, align: 'right' });
      doc.text('TAXABLE', cols.taxable.x, y + 7, { width: cols.taxable.w, align: 'right' });
      doc.text('GST %', cols.rate.x, y + 7, { width: cols.rate.w, align: 'right' });
      doc.text(
        taxMode === 'CGST_SGST' ? 'CGST+SGST' : taxMode === 'IGST' ? 'IGST' : 'GST AMT',
        cols.tax.x,
        y + 7,
        { width: cols.tax.w, align: 'right' },
      );
      doc.text('TOTAL (INR)', cols.total.x, y + 7, { width: cols.total.w, align: 'right' });

      y += 22;
      let itemsSubtotal = 0;
      let totalTaxable = 0;
      let totalGst = 0;

      data.items.forEach((item, idx) => {
        const qty = Math.max(1, Number(item.quantity || 1));
        const gstRate = Math.max(0, Number(item.gstRate ?? 18));
        const divisor = 1 + gstRate / 100;
        const lineTotal = round2(item.totalPrice || item.unitPrice * qty);
        const taxableValue =
          item.taxableValue !== undefined && item.taxableValue !== null
            ? round2(item.taxableValue)
            : round2(lineTotal / divisor);
        const gstAmount =
          item.gstAmount !== undefined && item.gstAmount !== null
            ? round2(item.gstAmount)
            : round2(lineTotal - taxableValue);

        itemsSubtotal += lineTotal;
        totalTaxable += taxableValue;
        totalGst += gstAmount;

        const descHeight = doc.heightOfString(item.productName || 'Product', {
          width: cols.desc.w,
        });
        const rowHeight = Math.max(26, descHeight + 14);

        if (y + rowHeight > doc.page.height - 170) {
          doc.addPage();
          y = 40;
        }

        if (idx % 2 === 1) {
          doc.rect(startX, y, pageWidth, rowHeight).fill('#F8FAFC');
        }
        doc
          .moveTo(startX, y + rowHeight)
          .lineTo(startX + pageWidth, y + rowHeight)
          .lineWidth(0.5)
          .strokeColor('#E2E8F0')
          .stroke();

        const taxLabel =
          taxMode === 'CGST_SGST'
            ? `${round2(gstAmount / 2).toFixed(2)} + ${round2(gstAmount / 2).toFixed(2)}`
            : gstAmount.toFixed(2);

        doc.fillColor('#1E293B').font('Helvetica').fontSize(7.8);
        doc.text(String(idx + 1), cols.idx.x, y + 7, { width: cols.idx.w });
        doc
          .font('Helvetica-Bold')
          .text(item.productName || 'Product', cols.desc.x, y + 7, {
            width: cols.desc.w,
          });
        doc.font('Helvetica').fillColor('#475569');
        doc.text(item.hsnCode || '—', cols.hsn.x, y + 7, { width: cols.hsn.w });
        doc.text(String(qty), cols.qty.x, y + 7, { width: cols.qty.w, align: 'right' });
        doc.text(taxableValue.toFixed(2), cols.taxable.x, y + 7, {
          width: cols.taxable.w,
          align: 'right',
        });
        doc.text(`${gstRate}%`, cols.rate.x, y + 7, {
          width: cols.rate.w,
          align: 'right',
        });
        doc.text(taxLabel, cols.tax.x, y + 7, {
          width: cols.tax.w,
          align: 'right',
        });
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .text(lineTotal.toFixed(2), cols.total.x, y + 7, {
            width: cols.total.w,
            align: 'right',
          });

        y += rowHeight;
      });

      itemsSubtotal = round2(itemsSubtotal);
      totalTaxable = round2(totalTaxable);
      totalGst = round2(totalGst);

      const discount = round2(data.discount);
      const shipping = round2(data.shippingCharge);
      const expectedWithoutPlatform = round2(
        Math.max(0, itemsSubtotal - discount + shipping),
      );
      const storedTotal = round2(data.totalAmount);
      const diff = round2(storedTotal - expectedWithoutPlatform);
      const inferredPlatformFee = diff >= 5 && diff <= 25 ? Math.round(diff) : 0;
      const preRoundTotal = round2(
        Math.max(0, itemsSubtotal - discount + shipping + inferredPlatformFee),
      );
      const roundOff = round2(storedTotal - preRoundTotal);

      y += 14;
      if (y + 150 > doc.page.height - 40) {
        doc.addPage();
        y = 40;
      }

      const sumX = startX + pageWidth - 235;
      const sumW = 235;

      doc
        .fillColor('#475569')
        .font('Helvetica-Bold')
        .fontSize(7.8)
        .text('AMOUNT IN WORDS', startX, y + 4);
      doc
        .fillColor('#0F172A')
        .font('Helvetica')
        .fontSize(8.5)
        .text(numberToIndianWords(storedTotal), startX, y + 18, {
          width: pageWidth - sumW - 24,
        });
      doc
        .fillColor('#64748B')
        .font('Helvetica-Oblique')
        .fontSize(7.3)
        .text(
          'Note: Product prices are inclusive of applicable GST. GST shown in the breakdown is already included in the Item Total and is not charged again.',
          startX,
          y + 52,
          { width: pageWidth - sumW - 24 },
        );

      const summaryRows: Array<{ label: string; value: string; muted?: boolean }> = [
        { label: 'Item Total (incl. GST)', value: formatInr(itemsSubtotal) },
        { label: 'Taxable Value', value: formatInr(totalTaxable), muted: true },
      ];

      if (taxMode === 'CGST_SGST') {
        const half = round2(totalGst / 2);
        summaryRows.push(
          { label: 'Included CGST', value: formatInr(half), muted: true },
          { label: 'Included SGST', value: formatInr(round2(totalGst - half)), muted: true },
        );
      } else if (taxMode === 'IGST') {
        summaryRows.push({
          label: 'Included IGST',
          value: formatInr(totalGst),
          muted: true,
        });
      } else {
        summaryRows.push({
          label: 'Included GST',
          value: formatInr(totalGst),
          muted: true,
        });
      }

      if (discount > 0) {
        summaryRows.push({
          label: data.couponCode ? `Discount (${data.couponCode})` : 'Coupon Discount',
          value: `- ${formatInr(discount)}`,
        });
      }
      if (inferredPlatformFee > 0) {
        summaryRows.push({
          label: 'Platform Fee',
          value: formatInr(inferredPlatformFee),
        });
      }
      summaryRows.push({
        label: 'Shipping Charges',
        value: shipping > 0 ? formatInr(shipping) : 'FREE',
      });
      if (Math.abs(roundOff) >= 0.01 && Math.abs(roundOff) <= 1) {
        summaryRows.push({
          label: 'Round Off',
          value: `${roundOff > 0 ? '+' : '-'} ${formatInr(Math.abs(roundOff))}`,
          muted: true,
        });
      } else if (Math.abs(roundOff) > 1) {
        summaryRows.push({
          label: roundOff > 0 ? 'Addl. Tax / Fee (Legacy)' : 'Adjustment (Legacy)',
          value: `${roundOff > 0 ? '+' : '-'} ${formatInr(Math.abs(roundOff))}`,
          muted: true,
        });
      }

      doc
        .roundedRect(sumX, y, sumW, summaryRows.length * 16 + 34, 6)
        .lineWidth(0.75)
        .strokeColor('#CBD5E1')
        .stroke();

      let ry = y + 8;
      for (const row of summaryRows) {
        doc
          .fillColor(row.muted ? '#64748B' : '#1E293B')
          .font(row.muted ? 'Helvetica' : 'Helvetica-Bold')
          .fontSize(8)
          .text(row.label, sumX + 10, ry, { width: sumW - 95 });
        doc.text(row.value, sumX + sumW - 95, ry, { width: 85, align: 'right' });
        ry += 16;
      }

      doc.rect(sumX, ry + 2, sumW, 24).fill('#074139');
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text('GRAND TOTAL', sumX + 10, ry + 9, { width: 110 });
      doc.text(formatInr(storedTotal), sumX + sumW - 115, ry + 9, {
        width: 105,
        align: 'right',
      });

      const footY = Math.max(ry + 44, doc.page.height - 62);
      doc
        .moveTo(startX, footY)
        .lineTo(startX + pageWidth, footY)
        .lineWidth(0.5)
        .strokeColor('#CBD5E1')
        .stroke();
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(7.5)
        .text(
          'This is a computer-generated tax invoice and does not require a physical signature.',
          startX,
          footY + 8,
          { width: pageWidth, align: 'center' },
        );
      doc.text(
        `Seller: ${data.seller.name || 'OBPARK'}   |   Thank you for shopping with OBPARK!`,
        startX,
        footY + 20,
        { width: pageWidth, align: 'center' },
      );

      doc.end();
    });
  }
}
