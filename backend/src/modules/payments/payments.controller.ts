import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards, Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto, UpdatePaymentDto } from './dto/payment.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaymentStatus } from '../../entities/payment.entity';
import { IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class PaymentFilterDto extends PaginationDto {
  @ApiProperty({ required: false, enum: PaymentStatus })
  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  endDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  propertyId?: string;
}

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private service: PaymentsService) {}

  @Get('analytics')
  @ApiOperation({ summary: 'Get 12-month payment analytics' })
  getAnalytics(@CurrentUser('landlord_id') landlordId: string) {
    return this.service.getAnalytics(landlordId);
  }

  @Get('export')
  @ApiOperation({ summary: 'Export payments as CSV' })
  async exportCsv(
    @CurrentUser('landlord_id') landlordId: string,
    @Res() res: Response,
  ) {
    const csv = await this.service.exportCsv(landlordId);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="payments.csv"');
    res.send(csv);
  }

  @Get()
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() query: PaymentFilterDto) {
    return this.service.findAll(landlordId, query, {
      status: query.status,
      startDate: query.startDate,
      endDate: query.endDate,
      propertyId: query.propertyId,
    });
  }

  @Post()
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreatePaymentDto) {
    return this.service.create(landlordId, dto);
  }

  @Post('bulk-import')
  @ApiOperation({ summary: 'Bulk import payments from CSV string' })
  bulkImport(@CurrentUser('landlord_id') landlordId: string, @Body('csv') csv: string) {
    return this.service.bulkImport(landlordId, csv);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.findOne(id, landlordId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdatePaymentDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Patch(':id/mark-paid')
  @ApiOperation({ summary: 'Mark payment as paid' })
  markPaid(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.markPaid(id, landlordId);
  }
}
