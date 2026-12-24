import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SettleShipmentDto {
  @IsString()
  @IsNotEmpty()
  settlementRef!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
