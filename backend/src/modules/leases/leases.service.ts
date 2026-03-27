import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, MoreThan } from 'typeorm';
import { Lease, LeaseStatus } from '../../entities/lease.entity';
import { Unit, UnitStatus } from '../../entities/unit.entity';
import { CreateLeaseDto, UpdateLeaseDto } from './dto/lease.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { MinioService } from '../../common/services/minio.service';

@Injectable()
export class LeasesService {
  constructor(
    @InjectRepository(Lease) private leaseRepo: Repository<Lease>,
    @InjectRepository(Unit) private unitRepo: Repository<Unit>,
    private dataSource: DataSource,
    private minioService: MinioService,
  ) {}

  async findAll(landlordId: string, pagination: PaginationDto, status?: LeaseStatus) {
    const { page = 1, limit = 20 } = pagination;
    const where: any = { landlord_id: landlordId };
    if (status) where.status = status;

    const [data, total] = await this.leaseRepo.findAndCount({
      where,
      relations: ['unit', 'unit.property', 'tenant'],
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<Lease> {
    const lease = await this.leaseRepo.findOne({
      where: { id, landlord_id: landlordId },
      relations: ['unit', 'unit.property', 'tenant'],
    });
    if (!lease) throw new NotFoundException('Lease not found');
    return lease;
  }

  async create(landlordId: string, dto: CreateLeaseDto): Promise<Lease> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const lease = qr.manager.create(Lease, {
        ...dto,
        monthly_rent: String(dto.monthly_rent),
        deposit_amount: String(dto.deposit_amount),
        landlord_id: landlordId,
        status: dto.status || LeaseStatus.PENDING,
      } as any);
      const saved = await qr.manager.save(lease);

      if (saved.status === LeaseStatus.ACTIVE) {
        await qr.manager.update(Unit, dto.unit_id, { status: UnitStatus.OCCUPIED });
      }

      await qr.commitTransaction();
      return this.findOne(saved.id, landlordId);
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async update(id: string, landlordId: string, dto: UpdateLeaseDto): Promise<Lease> {
    const qr = this.dataSource.createQueryRunner();
    await qr.connect();
    await qr.startTransaction();
    try {
      const lease = await this.findOne(id, landlordId);
      Object.assign(lease, dto);
      const saved = await qr.manager.save(lease);

      if (dto.status === LeaseStatus.ACTIVE) {
        await qr.manager.update(Unit, lease.unit_id, { status: UnitStatus.OCCUPIED });
      } else if (dto.status === LeaseStatus.TERMINATED || dto.status === LeaseStatus.EXPIRED) {
        await qr.manager.update(Unit, lease.unit_id, { status: UnitStatus.VACANT });
      }

      await qr.commitTransaction();
      return saved;
    } catch (err) {
      await qr.rollbackTransaction();
      throw err;
    } finally {
      await qr.release();
    }
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const lease = await this.findOne(id, landlordId);
    await this.leaseRepo.remove(lease);
  }

  async getExpiring(landlordId: string, days: number) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + days);
    return this.leaseRepo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.unit', 'unit')
      .leftJoinAndSelect('unit.property', 'property')
      .leftJoinAndSelect('l.tenant', 'tenant')
      .where('l.landlord_id = :landlordId', { landlordId })
      .andWhere('l.status = :status', { status: LeaseStatus.ACTIVE })
      .andWhere('l.end_date <= :cutoff', { cutoff: cutoff.toISOString().split('T')[0] })
      .andWhere('l.end_date >= :today', { today: new Date().toISOString().split('T')[0] })
      .getMany();
  }

  async uploadDocument(
    id: string,
    landlordId: string,
    file: Express.Multer.File,
  ): Promise<Lease> {
    const lease = await this.findOne(id, landlordId);
    const key = await this.minioService.upload(
      landlordId,
      'leases',
      id,
      file.originalname,
      file.buffer,
      file.mimetype,
    );
    lease.document_url = key;
    return this.leaseRepo.save(lease);
  }
}
