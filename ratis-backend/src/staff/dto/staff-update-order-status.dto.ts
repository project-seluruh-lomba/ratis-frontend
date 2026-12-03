import { OrderStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class StaffUpdateOrderStatusDto {
  @IsEnum(OrderStatus, { message: 'Status pesanan tidak valid' })
  status!: OrderStatus;

  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'Alasan pembatalan minimal 10 karakter' })
  @MaxLength(300, { message: 'Alasan maksimal 300 karakter' })
  reason?: string;
}
