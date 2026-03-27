import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TenantPortalController } from './tenant-portal.controller';
import { TenantPortalService } from './tenant-portal.service';
import { Tenant } from '../../entities/tenant.entity';
import { Lease } from '../../entities/lease.entity';
import { Payment } from '../../entities/payment.entity';
import { MaintenanceRequest } from '../../entities/maintenance-request.entity';
import { Document } from '../../entities/document.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Tenant, Lease, Payment, MaintenanceRequest, Document])],
  controllers: [TenantPortalController],
  providers: [TenantPortalService],
})
export class TenantPortalModule {}
