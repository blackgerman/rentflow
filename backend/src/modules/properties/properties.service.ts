import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Property } from '../../entities/property.entity';
import { Unit, UnitStatus } from '../../entities/unit.entity';
import { Payment, PaymentStatus } from '../../entities/payment.entity';
import { CreatePropertyDto, UpdatePropertyDto } from './dto/property.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class PropertiesService {
  constructor(
    @InjectRepository(Property) private propertyRepo: Repository<Property>,
    @InjectRepository(Unit) private unitRepo: Repository<Unit>,
    @InjectRepository(Payment) private paymentRepo: Repository<Payment>,
  ) {}

  async findAll(landlordId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.propertyRepo.findAndCount({
      where: { landlord_id: landlordId },
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<Property> {
    const property = await this.propertyRepo.findOne({
      where: { id, landlord_id: landlordId },
    });
    if (!property) throw new NotFoundException('Property not found');
    return property;
  }

  async create(landlordId: string, dto: CreatePropertyDto): Promise<Property> {
    // TODO: geocoding — v2 (populate latitude/longitude from address + city)
    const property = this.propertyRepo.create({ ...dto, landlord_id: landlordId });
    return this.propertyRepo.save(property);
  }

  async update(id: string, landlordId: string, dto: UpdatePropertyDto): Promise<Property> {
    const property = await this.findOne(id, landlordId);
    // TODO: geocoding — v2 (re-geocode if address changed)
    Object.assign(property, dto);
    return this.propertyRepo.save(property);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const property = await this.findOne(id, landlordId);
    await this.propertyRepo.remove(property);
  }

  async getUnits(propertyId: string, landlordId: string) {
    await this.findOne(propertyId, landlordId);
    return this.unitRepo.find({
      where: { property_id: propertyId },
      order: { unit_number: 'ASC' },
    });
  }

  async getStats(propertyId: string, landlordId: string) {
    await this.findOne(propertyId, landlordId);

    const total = await this.unitRepo.count({ where: { property_id: propertyId } });
    const occupied = await this.unitRepo.count({
      where: { property_id: propertyId, status: UnitStatus.OCCUPIED },
    });

    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const lastOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .split('T')[0];

    const revenue = await this.paymentRepo
      .createQueryBuilder('p')
      .select('SUM(p.amount)', 'total')
      .innerJoin('p.lease', 'l')
      .innerJoin('l.unit', 'u')
      .where('u.property_id = :propertyId', { propertyId })
      .andWhere('p.status = :status', { status: PaymentStatus.PAID })
      .andWhere('p.due_date BETWEEN :start AND :end', { start: firstOfMonth, end: lastOfMonth })
      .getRawOne();

    return {
      total_units: total,
      occupied_units: occupied,
      vacancy_rate: total > 0 ? Math.round(((total - occupied) / total) * 100) : 0,
      monthly_revenue: revenue?.total || '0',
    };
  }
}
