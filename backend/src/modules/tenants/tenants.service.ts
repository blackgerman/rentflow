import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Tenant } from '../../entities/tenant.entity';
import { Lease } from '../../entities/lease.entity';
import { Payment } from '../../entities/payment.entity';
import { CreateTenantDto, UpdateTenantDto } from './dto/tenant.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant) private tenantRepo: Repository<Tenant>,
    @InjectRepository(Lease) private leaseRepo: Repository<Lease>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
  ) {}

  async findAll(landlordId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.tenantRepo.findAndCount({
      where: { landlord_id: landlordId },
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<Tenant> {
    const tenant = await this.tenantRepo.findOne({ where: { id, landlord_id: landlordId } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async create(landlordId: string, dto: CreateTenantDto): Promise<Tenant> {
    const existing = await this.tenantRepo.findOne({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already registered');
    const password_hash = await bcrypt.hash(dto.password, 12);
    const tenant = this.tenantRepo.create({ ...dto, landlord_id: landlordId, password_hash });
    return this.tenantRepo.save(tenant);
  }

  async update(id: string, landlordId: string, dto: UpdateTenantDto): Promise<Tenant> {
    const tenant = await this.findOne(id, landlordId);
    Object.assign(tenant, dto);
    return this.tenantRepo.save(tenant);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const tenant = await this.findOne(id, landlordId);
    await this.tenantRepo.remove(tenant);
  }

  async getLeases(tenantId: string, landlordId: string) {
    await this.findOne(tenantId, landlordId);
    return this.leaseRepo.find({
      where: { tenant_id: tenantId, landlord_id: landlordId },
      relations: ['unit', 'unit.property'],
      order: { created_at: 'DESC' },
    });
  }

  async getPayments(tenantId: string, landlordId: string, pagination: PaginationDto) {
    await this.findOne(tenantId, landlordId);
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.paymentRepo.findAndCount({
      where: { tenant_id: tenantId, landlord_id: landlordId },
      order: { due_date: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }
}
