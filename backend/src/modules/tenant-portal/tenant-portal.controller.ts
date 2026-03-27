import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { TenantPortalService } from './tenant-portal.service';
import { CreateMaintenanceDto } from '../maintenance/dto/maintenance.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Tenant Portal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('tenant')
@Controller('portal')
export class TenantPortalController {
  constructor(private service: TenantPortalService) {}

  @Get('me')
  @ApiOperation({ summary: 'Tenant: get own profile' })
  getMe(@CurrentUser('id') tenantId: string) {
    return this.service.getMe(tenantId);
  }

  @Get('lease')
  @ApiOperation({ summary: 'Tenant: get active lease' })
  getActiveLease(@CurrentUser('id') tenantId: string) {
    return this.service.getActiveLease(tenantId);
  }

  @Get('payments')
  @ApiOperation({ summary: 'Tenant: payment history' })
  getPayments(@CurrentUser('id') tenantId: string, @Query() pagination: PaginationDto) {
    return this.service.getPayments(tenantId, pagination);
  }

  @Post('maintenance')
  @ApiOperation({ summary: 'Tenant: submit maintenance request' })
  createMaintenance(@CurrentUser('id') tenantId: string, @Body() dto: CreateMaintenanceDto) {
    return this.service.createMaintenance(tenantId, dto);
  }

  @Get('maintenance')
  @ApiOperation({ summary: 'Tenant: get own maintenance requests' })
  getMaintenanceRequests(@CurrentUser('id') tenantId: string, @Query() pagination: PaginationDto) {
    return this.service.getMaintenanceRequests(tenantId, pagination);
  }

  @Get('documents')
  @ApiOperation({ summary: 'Tenant: get documents linked to own lease' })
  getDocuments(@CurrentUser('id') tenantId: string) {
    return this.service.getDocuments(tenantId);
  }
}
