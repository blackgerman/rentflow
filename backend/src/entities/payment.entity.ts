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
import { Lease } from './lease.entity';
import { Tenant } from './tenant.entity';
import { Landlord } from './landlord.entity';

export enum PaymentMethod {
  CASH = 'cash',
  BANK_TRANSFER = 'bank_transfer',
  CHEQUE = 'cheque',
  E_TRANSFER = 'e_transfer',
  ONLINE = 'online',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  LATE = 'late',
  PARTIAL = 'partial',
  FAILED = 'failed',
}

@Entity('payments')
@Index(['landlord_id', 'due_date'])
@Index(['lease_id', 'status'])
export class Payment {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  lease_id: string;

  @ManyToOne(() => Lease, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lease_id' })
  lease: Lease;

  @Column()
  tenant_id: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column()
  landlord_id: string;

  @ManyToOne(() => Landlord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'landlord_id' })
  landlord: Landlord;

  @ApiProperty()
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: string;

  @ApiProperty()
  @Column({ default: 'CAD' })
  currency: string;

  @ApiProperty({ required: false })
  @Column({ type: 'date', nullable: true })
  payment_date: string;

  @ApiProperty()
  @Column({ type: 'date' })
  due_date: string;

  @ApiProperty({ enum: PaymentMethod, required: false })
  @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
  payment_method: PaymentMethod;

  @ApiProperty({ enum: PaymentStatus })
  @Column({ type: 'enum', enum: PaymentStatus, default: PaymentStatus.PENDING })
  status: PaymentStatus;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  reference_number: string;

  @ApiProperty({ required: false })
  @Column({ type: 'text', nullable: true })
  notes: string;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;
}
