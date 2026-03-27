import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Landlord } from './landlord.entity';

export enum DocumentFileType {
  PDF = 'pdf',
  IMAGE = 'image',
  DOC = 'doc',
  OTHER = 'other',
}

export enum DocumentUploadedBy {
  LANDLORD = 'landlord',
  TENANT = 'tenant',
  STAFF = 'staff',
}

@Entity('documents')
export class Document {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  landlord_id: string;

  @ManyToOne(() => Landlord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'landlord_id' })
  landlord: Landlord;

  @ApiProperty()
  @Column()
  related_entity_type: string;

  @ApiProperty()
  @Column('uuid')
  related_entity_id: string;

  @ApiProperty()
  @Column()
  name: string;

  @ApiProperty()
  @Column()
  file_url: string;

  @ApiProperty({ enum: DocumentFileType })
  @Column({ type: 'enum', enum: DocumentFileType })
  file_type: DocumentFileType;

  @ApiProperty({ enum: DocumentUploadedBy })
  @Column({ type: 'enum', enum: DocumentUploadedBy })
  uploaded_by: DocumentUploadedBy;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;
}
