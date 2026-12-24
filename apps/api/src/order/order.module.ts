import { Module } from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderController } from './order.controller';
import { OrderInvoicePdfService } from './order-invoice-pdf.service';

@Module({
  providers: [OrderService, OrderInvoicePdfService],
  controllers: [OrderController],
})
export class OrderModule {}
