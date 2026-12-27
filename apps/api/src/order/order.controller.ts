import {
  Controller,
  Get,
  Patch,
  Query,
  Param,
  Body,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { OrderService } from './order.service';
import { UpdateOrderStatusDto } from './order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class OrderController {
  constructor(private orderService: OrderService) {}

  @Get('counts')
  getCounts() {
    return this.orderService.getOrderCounts();
  }

  @Get()
  list(@Query('limit') limit?: string, @Query('offset') offset?: string) {
    return this.orderService.listOrders(
      limit ? Number(limit) : undefined,
      offset ? Number(offset) : undefined,
    );
  }

  @Get(':orderId/invoice')
  async downloadInvoice(
    @Param('orderId') orderId: string,
    @Res() res: Response,
  ) {
    const { buffer, fileName } =
      await this.orderService.generateOrderInvoicePdf(orderId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${fileName}"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Patch(':orderId/status')
  updateStatus(
    @Param('orderId') orderId: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(orderId, dto.status);
  }

  @Patch(':orderId/payment/confirm-cod')
  confirmCodPayment(@Param('orderId') orderId: string) {
    return this.orderService.confirmCodPayment(orderId);
  }
}
