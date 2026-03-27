import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
  UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { LeasesService } from './leases.service';
import { CreateLeaseDto, UpdateLeaseDto } from './dto/lease.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { LeaseStatus } from '../../entities/lease.entity';
import { IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class LeaseFilterDto extends PaginationDto {
  @ApiProperty({ required: false, enum: LeaseStatus })
  @IsOptional()
  @IsEnum(LeaseStatus)
  status?: LeaseStatus;
}

@ApiTags('Leases')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('leases')
export class LeasesController {
  constructor(private service: LeasesService) {}

  @Get()
  findAll(
    @CurrentUser('landlord_id') landlordId: string,
    @Query() query: LeaseFilterDto,
  ) {
    return this.service.findAll(landlordId, query, query.status);
  }

  @Post()
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreateLeaseDto) {
    return this.service.create(landlordId, dto);
  }

  @Get('expiring')
  @ApiOperation({ summary: 'Get leases expiring within N days' })
  getExpiring(
    @CurrentUser('landlord_id') landlordId: string,
    @Query('days') days: number = 30,
  ) {
    return this.service.getExpiring(landlordId, Number(days));
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.findOne(id, landlordId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdateLeaseDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Post(':id/document')
  @ApiOperation({ summary: 'Upload lease document' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  uploadDocument(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.service.uploadDocument(id, landlordId, file);
  }
}
