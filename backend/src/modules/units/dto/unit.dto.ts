import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEnum, IsInt, IsOptional, IsNumber, IsUUID } from 'class-validator';
import { UnitStatus } from '../../../entities/unit.entity';

export class CreateUnitDto {
  @ApiProperty()
  @IsUUID()
  property_id: string;

  @ApiProperty()
  @IsString()
  unit_number: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  floor?: number;

  @ApiProperty()
  @IsInt()
  bedrooms: number;

  @ApiProperty()
  @IsInt()
  bathrooms: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  area_sqm?: number;

  @ApiProperty()
  @IsNumber()
  base_rent: number;
}

export class UpdateUnitDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  unit_number?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  floor?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  bedrooms?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  bathrooms?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  area_sqm?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  base_rent?: number;
}

export class UpdateUnitStatusDto {
  @ApiProperty({ enum: UnitStatus })
  @IsEnum(UnitStatus)
  status: UnitStatus;
}
