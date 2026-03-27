import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document, DocumentFileType, DocumentUploadedBy } from '../../entities/document.entity';
import { MinioService } from '../../common/services/minio.service';

const ALLOWED_TYPES: Record<string, DocumentFileType> = {
  'application/pdf': DocumentFileType.PDF,
  'image/jpeg': DocumentFileType.IMAGE,
  'image/jpg': DocumentFileType.IMAGE,
  'image/png': DocumentFileType.IMAGE,
  'application/msword': DocumentFileType.DOC,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': DocumentFileType.DOC,
};

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document) private docRepo: Repository<Document>,
    private minioService: MinioService,
  ) {}

  async findAll(landlordId: string, entityType?: string, entityId?: string) {
    const where: any = { landlord_id: landlordId };
    if (entityType) where.related_entity_type = entityType;
    if (entityId) where.related_entity_id = entityId;
    return this.docRepo.find({ where, order: { created_at: 'DESC' } });
  }

  async upload(
    landlordId: string,
    entityType: string,
    entityId: string,
    name: string,
    file: Express.Multer.File,
  ): Promise<Document> {
    if (file.size > 20 * 1024 * 1024) {
      throw new BadRequestException('File too large (max 20MB)');
    }
    const fileType = ALLOWED_TYPES[file.mimetype];
    if (!fileType) {
      throw new BadRequestException('File type not allowed');
    }

    const key = await this.minioService.upload(
      landlordId,
      entityType,
      entityId,
      file.originalname,
      file.buffer,
      file.mimetype,
    );

    const doc = this.docRepo.create({
      landlord_id: landlordId,
      related_entity_type: entityType,
      related_entity_id: entityId,
      name,
      file_url: key,
      file_type: fileType,
      uploaded_by: DocumentUploadedBy.LANDLORD,
    });
    return this.docRepo.save(doc);
  }

  async getDownloadUrl(id: string, landlordId: string): Promise<string> {
    const doc = await this.docRepo.findOne({ where: { id, landlord_id: landlordId } });
    if (!doc) throw new NotFoundException('Document not found');
    return this.minioService.getPresignedUrl(doc.file_url, 900);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const doc = await this.docRepo.findOne({ where: { id, landlord_id: landlordId } });
    if (!doc) throw new NotFoundException('Document not found');
    try {
      await this.minioService.delete(doc.file_url);
    } catch {
      // file may not exist in storage
    }
    await this.docRepo.remove(doc);
  }
}
