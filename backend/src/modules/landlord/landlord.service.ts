import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Landlord } from '../../entities/landlord.entity';
import { Payment, PaymentStatus } from '../../entities/payment.entity';
import { Property } from '../../entities/property.entity';
import { Unit, UnitStatus } from '../../entities/unit.entity';
import { MaintenanceRequest, MaintenanceStatus } from '../../entities/maintenance-request.entity';

export class UpdateLandlordDto {
  full_name?: string;
  company_name?: string;
  phone?: string;
}

@Injectable()
export class LandlordService {
  constructor(
    @InjectRepository(Landlord) private landlordRepo: Repository<Landlord>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
    @InjectRepository(Property) private propertyRepo: Repository<Property>,
    @InjectRepository(Unit) private unitRepo: Repository<Unit>,
    @InjectRepository(MaintenanceRequest) private maintenanceRepo: Repository<MaintenanceRequest>,
  ) {}

  async getMe(landlordId: string): Promise<Landlord> {
    const landlord = await this.landlordRepo.findOne({ where: { id: landlordId } });
    if (!landlord) throw new NotFoundException('Landlord not found');
    return landlord;
  }

  async updateMe(landlordId: string, dto: UpdateLandlordDto): Promise<Landlord> {
    await this.landlordRepo.update(landlordId, dto);
    return this.getMe(landlordId);
  }

  async getStats(landlordId: string) {
    const total_properties = await this.propertyRepo.count({ where: { landlord_id: landlordId } });
    const total_units = await this.unitRepo.count({
      where: { property: { landlord_id: landlordId } },
      relations: ['property'],
    });
    const occupied_units = await this.unitRepo.count({
      where: { status: UnitStatus.OCCUPIED, property: { landlord_id: landlordId } },
      relations: ['property'],
    });
    const occupancy_rate =
      total_units > 0 ? Math.round((occupied_units / total_units) * 100) : 0;

    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split('T')[0];
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0];

    const paidPayments = await this.paymentRepo
      .createQueryBuilder('p')
      .select('SUM(p.amount)', 'total')
      .where('p.landlord_id = :landlordId', { landlordId })
      .andWhere('p.status = :status', { status: PaymentStatus.PAID })
      .andWhere('p.due_date BETWEEN :start AND :end', {
        start: firstOfMonth,
        end: lastOfMonth,
      })
      .getRawOne();

    const pendingPayments = await this.paymentRepo
      .createQueryBuilder('p')
      .select('SUM(p.amount)', 'total')
      .where('p.landlord_id = :landlordId', { landlordId })
      .andWhere('p.status IN (:...statuses)', { statuses: [PaymentStatus.PENDING, PaymentStatus.LATE] })
      .andWhere('p.due_date BETWEEN :start AND :end', {
        start: firstOfMonth,
        end: lastOfMonth,
      })
      .getRawOne();

    const open_maintenance_count = await this.maintenanceRepo.count({
      where: { landlord_id: landlordId, status: MaintenanceStatus.OPEN },
    });

    const late_payments_count = await this.paymentRepo.count({
      where: { landlord_id: landlordId, status: PaymentStatus.LATE },
    });

    return {
      total_properties,
      total_units,
      occupied_units,
      occupancy_rate,
      rent_collected_this_month: paidPayments?.total || '0',
      rent_outstanding: pendingPayments?.total || '0',
      open_maintenance_count,
      late_payments_count,
    };
  }
}
