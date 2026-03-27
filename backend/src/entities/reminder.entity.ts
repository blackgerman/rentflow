import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Landlord } from './landlord.entity';
import { Lease } from './lease.entity';

export enum ReminderType {
  RENT_DUE = 'rent_due',
  LEASE_EXPIRY = 'lease_expiry',
  CUSTOM = 'custom',
}

export enum ReminderChannel {
  EMAIL = 'email',
  SMS = 'sms',
  BOTH = 'both',
}

export enum ReminderStatus {
  SCHEDULED = 'scheduled',
  SENT = 'sent',
  FAILED = 'failed',
}

@Entity('reminders')
@Index(['send_at', 'status'])
export class Reminder {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  landlord_id: string;

  @ManyToOne(() => Landlord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'landlord_id' })
  landlord: Landlord;

  @Column({ nullable: true })
  lease_id: string;

  @ManyToOne(() => Lease, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'lease_id' })
  lease: Lease;

  @ApiProperty({ enum: ReminderType })
  @Column({ type: 'enum', enum: ReminderType })
  type: ReminderType;

  @ApiProperty({ enum: ReminderChannel })
  @Column({ type: 'enum', enum: ReminderChannel, default: ReminderChannel.EMAIL })
  channel: ReminderChannel;

  @ApiProperty()
  @Column({ type: 'timestamp' })
  send_at: Date;

  @ApiProperty({ required: false })
  @Column({ type: 'timestamp', nullable: true })
  sent_at: Date;

  @ApiProperty({ enum: ReminderStatus })
  @Column({ type: 'enum', enum: ReminderStatus, default: ReminderStatus.SCHEDULED })
  status: ReminderStatus;

  @ApiProperty()
  @Column({ type: 'text' })
  message_body: string;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;
}
