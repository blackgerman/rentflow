import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Unit } from '../../entities/unit.entity';
import { Property } from '../../entities/property.entity';
import { CreateUnitDto, UpdateUnitDto, UpdateUnitStatusDto } from './dto/unit.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class UnitsService {
  constructor(
    @InjectRepository(Unit) private unitRepo: Repository<Unit>,
    @InjectRepository(Property) private propertyRepo: Repository<Property>,
  ) {}

  async findAll(landlordId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.unitRepo.findAndCount({
      where: { property: { landlord_id: landlordId } },
      relations: ['property'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<Unit> {
    const unit = await this.unitRepo.findOne({
      where: { id, property: { landlord_id: landlordId } },
      relations: ['property'],
    });
    if (!unit) throw new NotFoundException('Unit not found');
    return unit;
  }

  async create(landlordId: string, dto: CreateUnitDto): Promise<Unit> {
    const property = await this.propertyRepo.findOne({
      where: { id: dto.property_id, landlord_id: landlordId },
    });
    if (!property) throw new NotFoundException('Property not found');
    const unit = this.unitRepo.create({ ...dto, base_rent: String(dto.base_rent) } as any) as unknown as Unit;
    return this.unitRepo.save(unit);
  }

  async update(id: string, landlordId: string, dto: UpdateUnitDto): Promise<Unit> {
    const unit = await this.findOne(id, landlordId);
    const patch: any = { ...dto };
    if (patch.base_rent !== undefined) patch.base_rent = String(patch.base_rent);
    Object.assign(unit, patch);
    return this.unitRepo.save(unit);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const unit = await this.findOne(id, landlordId);
    await this.unitRepo.remove(unit);
  }

  async updateStatus(id: string, landlordId: string, dto: UpdateUnitStatusDto): Promise<Unit> {
    const unit = await this.findOne(id, landlordId);
    unit.status = dto.status;
    return this.unitRepo.save(unit);
  }
}
