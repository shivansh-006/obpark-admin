import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ReturnReason, ReturnStatus, WarrantyStatus } from '@prisma/client';

export class CreateReturnDto {
  @IsString()
  @IsNotEmpty()
  orderId!: string;

  @IsString()
  @IsNotEmpty()
  orderItemId!: string;

  @IsString()
  @IsNotEmpty()
  customerId!: string;

  @IsEnum(ReturnReason)
  reason!: ReturnReason;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  evidenceImages?: string[];
}

export class UpdateReturnStatusDto {
  @IsEnum(ReturnStatus)
  status!: ReturnStatus;

  @IsOptional()
  @IsString()
  pickupCourier?: string;

  @IsOptional()
  @IsString()
  pickupAwb?: string;

  @IsOptional()
  @IsString()
  inspectionNotes?: string;
}

export class InspectReturnDto {
  @IsString()
  @IsNotEmpty()
  inspectionNotes!: string;

  @IsBoolean()
  isRestocked!: boolean;
}

export class ProcessRefundDto {
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  refundAmount!: number;

  @IsString()
  @IsNotEmpty()
  refundRef!: string;

  @IsOptional()
  @IsBoolean()
  isVendorResponsible?: boolean;
}

export class CreateWarrantyClaimDto {
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsOptional()
  @IsString()
  orderId?: string;

  @IsString()
  @IsNotEmpty()
  customerId!: string;

  @IsOptional()
  @IsString()
  serialNumber?: string;

  @IsString()
  @IsNotEmpty()
  issueDescription!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  evidenceFiles?: string[];
}

export class ResolveWarrantyClaimDto {
  @IsEnum(WarrantyStatus)
  status!: WarrantyStatus;

  @IsString()
  @IsNotEmpty()
  resolutionNotes!: string;
}
