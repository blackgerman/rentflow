import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
  UseInterceptors, UploadedFiles,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MaintenanceService } from './maintenance.service';
import {
  CreateMaintenanceDto,
  UpdateMaintenanceDto,
  UpdateMaintenanceStatusDto,
} from './dto/maintenance.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { MaintenanceStatus, MaintenancePriority } from '../../entities/maintenance-request.entity';
import { IsOptional, IsEnum, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class MaintenanceFilterDto extends PaginationDto {
  @ApiProperty({ required: false, enum: MaintenanceStatus })
  @IsOptional()
  @IsEnum(MaintenanceStatus)
  status?: MaintenanceStatus;

  @ApiProperty({ required: false, enum: MaintenancePriority })
  @IsOptional()
  @IsEnum(MaintenancePriority)
  priority?: MaintenancePriority;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  property_id?: string;
}

@ApiTags('Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('maintenance')
export class MaintenanceController {
  constructor(private service: MaintenanceService) {}

  @Get()
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() query: MaintenanceFilterDto) {
    return this.service.findAll(landlordId, query, {
      status: query.status,
      priority: query.priority,
      property_id: query.property_id,
    });
  }

  @Post()
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreateMaintenanceDto) {
    return this.service.create(landlordId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.findOne(id, landlordId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdateMaintenanceDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Change maintenance request status' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdateMaintenanceStatusDto,
  ) {
    return this.service.updateStatus(id, landlordId, dto);
  }

  @Post(':id/images')
  @ApiOperation({ summary: 'Upload images for maintenance request' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FilesInterceptor('images', 10))
  addImages(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.service.addImages(id, landlordId, files);
  }
}
