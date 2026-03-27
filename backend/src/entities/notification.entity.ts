import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

export enum RecipientType {
  LANDLORD = 'landlord',
  STAFF = 'staff',
  TENANT = 'tenant',
}

@Entity('notifications')
export class Notification {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty()
  @Column('uuid')
  recipient_id: string;

  @ApiProperty({ enum: RecipientType })
  @Column({ type: 'enum', enum: RecipientType })
  recipient_type: RecipientType;

  @ApiProperty()
  @Column()
  title: string;

  @ApiProperty()
  @Column({ type: 'text' })
  body: string;

  @ApiProperty({ required: false })
  @Column({ type: 'timestamp', nullable: true })
  read_at: Date;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;
}
