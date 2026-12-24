import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class OverrideDispatchDto {
  @IsString()
  @IsNotEmpty()
  courierName!: string;

  @IsString()
  @IsNotEmpty()
  trackingNumber!: string;

  @IsOptional()
  @IsString()
  courierWebsite?: string;
}
