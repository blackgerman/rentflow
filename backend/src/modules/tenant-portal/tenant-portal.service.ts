import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from '../../entities/tenant.entity';
import { Lease, LeaseStatus } from '../../entities/lease.entity';
import { Payment } from '../../entities/payment.entity';
import { MaintenanceRequest } from '../../entities/maintenance-request.entity';
import { Document } from '../../entities/document.entity';
import { CreateMaintenanceDto } from '../maintenance/dto/maintenance.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class TenantPortalService {
  constructor(
    @InjectRepository(Tenant) private tenantRepo: Repository<Tenant>,
    @InjectRepository(Lease) private leaseRepo: Repository<Lease>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    @InjectRepository(MaintenanceRequest) private maintenanceRepo: Repository<MaintenanceRequest>,
    @InjectRepository(Document) private docRepo: Repository<Document>,
  ) {}

  async getMe(tenantId: string): Promise<Tenant> {
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async getActiveLease(tenantId: string): Promise<Lease> {
    const lease = await this.leaseRepo.findOne({
      where: { tenant_id: tenantId, status: LeaseStatus.ACTIVE },
      relations: ['unit', 'unit.property'],
      order: { created_at: 'DESC' },
    });
    if (!lease) throw new NotFoundException('No active lease found');
    return lease;
  }

  async getPayments(tenantId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.paymentRepo.findAndCount({
      where: { tenant_id: tenantId },
      order: { due_date: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async createMaintenance(tenantId: string, dto: CreateMaintenanceDto): Promise<MaintenanceRequest> {
    const lease = await this.leaseRepo.findOne({
      where: { tenant_id: tenantId, status: LeaseStatus.ACTIVE },
    });
    if (!lease) throw new NotFoundException('No active lease — cannot submit maintenance request');

    const req = this.maintenanceRepo.create({
      ...dto,
      tenant_id: tenantId,
      landlord_id: lease.landlord_id,
    });
    return this.maintenanceRepo.save(req);
  }

  async getMaintenanceRequests(tenantId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.maintenanceRepo.findAndCount({
      where: { tenant_id: tenantId },
      relations: ['unit'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async getDocuments(tenantId: string) {
    const lease = await this.leaseRepo.findOne({
      where: { tenant_id: tenantId, status: LeaseStatus.ACTIVE },
    });
    if (!lease) return [];
    return this.docRepo.find({
      where: { related_entity_type: 'lease', related_entity_id: lease.id },
      order: { created_at: 'DESC' },
    });
  }
}
