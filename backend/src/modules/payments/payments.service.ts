import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Payment, PaymentStatus } from '../../entities/payment.entity';
import { Lease, LeaseStatus } from '../../entities/lease.entity';
import { CreatePaymentDto, UpdatePaymentDto } from './dto/payment.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    @InjectRepository(Lease) private leaseRepo: Repository<Lease>,
    private dataSource: DataSource,
  ) {}

  async findAll(
    landlordId: string,
    pagination: PaginationDto,
    filters: { status?: PaymentStatus; propertyId?: string; startDate?: string; endDate?: string },
  ) {
    const { page = 1, limit = 20 } = pagination;
    const qb = this.paymentRepo
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.tenant', 'tenant')
      .leftJoinAndSelect('p.lease', 'lease')
      .leftJoinAndSelect('lease.unit', 'unit')
      .leftJoinAndSelect('unit.property', 'property')
      .where('p.landlord_id = :landlordId', { landlordId })
      .orderBy('p.due_date', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.status) qb.andWhere('p.status = :status', { status: filters.status });
    if (filters.startDate) qb.andWhere('p.due_date >= :start', { start: filters.startDate });
    if (filters.endDate) qb.andWhere('p.due_date <= :end', { end: filters.endDate });
    if (filters.propertyId) qb.andWhere('property.id = :propertyId', { propertyId: filters.propertyId });

    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<Payment> {
    const payment = await this.paymentRepo.findOne({
      where: { id, landlord_id: landlordId },
      relations: ['tenant', 'lease', 'lease.unit', 'lease.unit.property'],
    });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async create(landlordId: string, dto: CreatePaymentDto): Promise<Payment> {
    const payment = this.paymentRepo.create({
      ...dto,
      amount: String(dto.amount),
      landlord_id: landlordId,
    } as any) as unknown as Payment;
    return this.paymentRepo.save(payment);
  }

  async update(id: string, landlordId: string, dto: UpdatePaymentDto): Promise<Payment> {
    const payment = await this.findOne(id, landlordId);
    const patch: any = { ...dto };
    if (patch.amount !== undefined) patch.amount = String(patch.amount);
    Object.assign(payment, patch);
    return this.paymentRepo.save(payment);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const payment = await this.findOne(id, landlordId);
    await this.paymentRepo.remove(payment);
  }

  async markPaid(id: string, landlordId: string): Promise<Payment> {
    const payment = await this.findOne(id, landlordId);
    payment.status = PaymentStatus.PAID;
    payment.payment_date = new Date().toISOString().split('T')[0];
    return this.paymentRepo.save(payment);
  }

  async bulkImport(landlordId: string, csv: string) {
    const lines = csv.split('\n').filter((l) => l.trim());
    const headers = lines[0].split(',').map((h) => h.trim());
    const results = { created: 0, errors: [] as string[] };

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => (row[h] = values[idx] || ''));

      try {
        const existing = await this.paymentRepo.findOne({
          where: { lease_id: row.lease_id, due_date: row.due_date, landlord_id: landlordId },
        });
        if (existing) {
          Object.assign(existing, {
            amount: row.amount,
            payment_date: row.payment_date || null,
            status: row.status || PaymentStatus.PENDING,
            payment_method: row.payment_method || null,
            reference_number: row.reference_number || null,
          });
          await this.paymentRepo.save(existing);
        } else {
          const lease = await this.leaseRepo.findOne({
            where: { id: row.lease_id, landlord_id: landlordId },
          });
          if (!lease) throw new Error(`Lease ${row.lease_id} not found`);
          const payment = this.paymentRepo.create({
            lease_id: row.lease_id,
            tenant_id: lease.tenant_id,
            landlord_id: landlordId,
            amount: row.amount,
            due_date: row.due_date,
            payment_date: row.payment_date || null,
            status: (row.status as PaymentStatus) || PaymentStatus.PENDING,
            payment_method: row.payment_method as any,
            reference_number: row.reference_number || null,
          });
          await this.paymentRepo.save(payment);
          results.created++;
        }
      } catch (err) {
        results.errors.push(`Row ${i}: ${err.message}`);
      }
    }
    return results;
  }

  async getAnalytics(landlordId: string) {
    const months: Array<{ month: string; collected: string; pending: string; late: string }> = [];
    const now = new Date();

    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const start = `${monthStr}-01`;
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];

      const collected = await this.paymentRepo
        .createQueryBuilder('p')
        .select('COALESCE(SUM(p.amount), 0)', 'total')
        .where('p.landlord_id = :landlordId', { landlordId })
        .andWhere('p.status = :s', { s: PaymentStatus.PAID })
        .andWhere('p.due_date BETWEEN :start AND :end', { start, end })
        .getRawOne();

      const pending = await this.paymentRepo
        .createQueryBuilder('p')
        .select('COALESCE(SUM(p.amount), 0)', 'total')
        .where('p.landlord_id = :landlordId', { landlordId })
        .andWhere('p.status = :s', { s: PaymentStatus.PENDING })
        .andWhere('p.due_date BETWEEN :start AND :end', { start, end })
        .getRawOne();

      const late = await this.paymentRepo
        .createQueryBuilder('p')
        .select('COALESCE(SUM(p.amount), 0)', 'total')
        .where('p.landlord_id = :landlordId', { landlordId })
        .andWhere('p.status = :s', { s: PaymentStatus.LATE })
        .andWhere('p.due_date BETWEEN :start AND :end', { start, end })
        .getRawOne();

      months.push({
        month: monthStr,
        collected: collected?.total || '0',
        pending: pending?.total || '0',
        late: late?.total || '0',
      });
    }
    return months;
  }

  async exportCsv(landlordId: string): Promise<string> {
    const payments = await this.paymentRepo.find({
      where: { landlord_id: landlordId },
      relations: ['tenant', 'lease', 'lease.unit'],
      order: { due_date: 'DESC' },
    });

    const header = 'id,tenant,unit,due_date,amount,currency,status,payment_method,reference_number,payment_date';
    const rows = payments.map((p) =>
      [
        p.id,
        p.tenant?.full_name || '',
        p.lease?.unit?.unit_number || '',
        p.due_date,
        p.amount,
        p.currency,
        p.status,
        p.payment_method || '',
        p.reference_number || '',
        p.payment_date || '',
      ].join(','),
    );
    return [header, ...rows].join('\n');
  }

  // Cron: every day at 00:05 — create pending payment records for active leases due today
  @Cron('5 0 * * *')
  async createDailyPayments() {
    const today = new Date();
    const dayOfMonth = today.getDate();
    const monthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const leases = await this.leaseRepo.find({
      where: { status: LeaseStatus.ACTIVE, rent_due_day: dayOfMonth },
    });

    for (const lease of leases) {
      const dueDate = `${monthStr}-${String(dayOfMonth).padStart(2, '0')}`;
      const existing = await this.paymentRepo.findOne({
        where: { lease_id: lease.id, due_date: dueDate },
      });
      if (!existing) {
        const payment = this.paymentRepo.create({
          lease_id: lease.id,
          tenant_id: lease.tenant_id,
          landlord_id: lease.landlord_id,
          amount: lease.monthly_rent,
          due_date: dueDate,
          status: PaymentStatus.PENDING,
        });
        await this.paymentRepo.save(payment);
      }
    }
  }

  // Cron: every day at 00:10 — mark payments late if pending > 5 days past due
  @Cron('10 0 * * *')
  async markLatePayments() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 5);
    const cutoffStr = cutoff.toISOString().split('T')[0];

    await this.paymentRepo
      .createQueryBuilder()
      .update(Payment)
      .set({ status: PaymentStatus.LATE })
      .where('status = :status', { status: PaymentStatus.PENDING })
      .andWhere('due_date < :cutoff', { cutoff: cutoffStr })
      .execute();
  }
}
