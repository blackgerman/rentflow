import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { TenantsService } from './tenants.service';
import { CreateTenantDto, UpdateTenantDto } from './dto/tenant.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Tenants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tenants')
export class TenantsController {
  constructor(private service: TenantsService) {}

  @Get()
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() pagination: PaginationDto) {
    return this.service.findAll(landlordId, pagination);
  }

  @Post()
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreateTenantDto) {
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
    @Body() dto: UpdateTenantDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Get(':id/leases')
  getLeases(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.getLeases(id, landlordId);
  }

  @Get(':id/payments')
  getPayments(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Query() pagination: PaginationDto,
  ) {
    return this.service.getPayments(id, landlordId, pagination);
  }
}
