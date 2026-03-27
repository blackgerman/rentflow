import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  MaintenanceRequest,
  MaintenanceStatus,
  MaintenancePriority,
} from '../../entities/maintenance-request.entity';
import {
  CreateMaintenanceDto,
  UpdateMaintenanceDto,
  UpdateMaintenanceStatusDto,
} from './dto/maintenance.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { MinioService } from '../../common/services/minio.service';

@Injectable()
export class MaintenanceService {
  constructor(
    @InjectRepository(MaintenanceRequest) private repo: Repository<MaintenanceRequest>,
    private minioService: MinioService,
  ) {}

  async findAll(
    landlordId: string,
    pagination: PaginationDto,
    filters: { status?: MaintenanceStatus; priority?: MaintenancePriority; property_id?: string },
  ) {
    const { page = 1, limit = 20 } = pagination;
    const qb = this.repo
      .createQueryBuilder('m')
      .leftJoinAndSelect('m.unit', 'unit')
      .leftJoinAndSelect('unit.property', 'property')
      .leftJoinAndSelect('m.tenant', 'tenant')
      .where('m.landlord_id = :landlordId', { landlordId })
      .orderBy('m.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (filters.status) qb.andWhere('m.status = :status', { status: filters.status });
    if (filters.priority) qb.andWhere('m.priority = :priority', { priority: filters.priority });
    if (filters.property_id) qb.andWhere('property.id = :propertyId', { propertyId: filters.property_id });

    const [data, total] = await qb.getManyAndCount();
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<MaintenanceRequest> {
    const req = await this.repo.findOne({
      where: { id, landlord_id: landlordId },
      relations: ['unit', 'unit.property', 'tenant'],
    });
    if (!req) throw new NotFoundException('Maintenance request not found');
    return req;
  }

  async create(landlordId: string, dto: CreateMaintenanceDto): Promise<MaintenanceRequest> {
    const req = this.repo.create({
      ...dto,
      landlord_id: landlordId,
      priority: dto.priority || MaintenancePriority.MEDIUM,
    });
    return this.repo.save(req);
  }

  async update(id: string, landlordId: string, dto: UpdateMaintenanceDto): Promise<MaintenanceRequest> {
    const req = await this.findOne(id, landlordId);
    if (dto.status === MaintenanceStatus.RESOLVED && req.status !== MaintenanceStatus.RESOLVED) {
      req.resolved_at = new Date();
    }
    Object.assign(req, dto);
    return this.repo.save(req);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const req = await this.findOne(id, landlordId);
    await this.repo.remove(req);
  }

  async updateStatus(
    id: string,
    landlordId: string,
    dto: UpdateMaintenanceStatusDto,
  ): Promise<MaintenanceRequest> {
    const req = await this.findOne(id, landlordId);
    if (dto.status === MaintenanceStatus.RESOLVED) req.resolved_at = new Date();
    req.status = dto.status;
    return this.repo.save(req);
  }

  async addImages(
    id: string,
    landlordId: string,
    files: Express.Multer.File[],
  ): Promise<MaintenanceRequest> {
    const req = await this.findOne(id, landlordId);
    const urls: string[] = [];
    for (const file of files) {
      const key = await this.minioService.upload(
        landlordId,
        'maintenance',
        id,
        file.originalname,
        file.buffer,
        file.mimetype,
      );
      urls.push(this.minioService.keyToUrl(key));
    }
    req.image_urls = [...(req.image_urls || []), ...urls];
    return this.repo.save(req);
  }
}
