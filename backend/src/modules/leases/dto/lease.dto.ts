import { ApiProperty } from '@nestjs/swagger';
import {
  IsString, IsEnum, IsUUID, IsNumber, IsOptional, IsDateString, IsInt, Min, Max,
} from 'class-validator';
import { LeaseStatus } from '../../../entities/lease.entity';

export class CreateLeaseDto {
  @ApiProperty()
  @IsUUID()
  unit_id: string;

  @ApiProperty()
  @IsUUID()
  tenant_id: string;

  @ApiProperty()
  @IsDateString()
  start_date: string;

  @ApiProperty()
  @IsDateString()
  end_date: string;

  @ApiProperty()
  @IsNumber()
  monthly_rent: number;

  @ApiProperty()
  @IsNumber()
  deposit_amount: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  deposit_paid_at?: string;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(28)
  rent_due_day: number;

  @ApiProperty({ required: false, enum: LeaseStatus })
  @IsOptional()
  @IsEnum(LeaseStatus)
  status?: LeaseStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateLeaseDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  start_date?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  end_date?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  monthly_rent?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  deposit_amount?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(28)
  rent_due_day?: number;

  @ApiProperty({ required: false, enum: LeaseStatus })
  @IsOptional()
  @IsEnum(LeaseStatus)
  status?: LeaseStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;
}
