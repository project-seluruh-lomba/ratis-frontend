import { Type } from 'class-transformer';
import {
  Allow,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @MinLength(3, { message: 'Nama produk minimal 3 karakter' })
  @MaxLength(100, { message: 'Nama produk maksimal 100 karakter' })
  name!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  categoryId?: string;

  @Type(() => Number)
  @IsInt({ message: 'Harga harus bilangan bulat rupiah' })
  @Min(1, { message: 'Harga harus lebih dari 0' })
  price!: number;

  @Type(() => Number)
  @IsInt({ message: 'Stok harus bilangan bulat' })
  @Min(0, { message: 'Stok tidak boleh negatif' })
  stock!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'minStock harus bilangan bulat' })
  @Min(0, { message: 'minStock tidak boleh negatif' })
  minStock?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Deskripsi maksimal 500 karakter' })
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  detail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  stockUnit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  sku?: string;

  @IsOptional()
  @IsIn(['aktif', 'nonaktif'])
  etalase?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsBoolean()
  favorite?: boolean;

  @IsOptional()
  @IsBoolean()
  seasonal?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;

  @IsOptional()
  @Allow()
  photos?: unknown;
}
