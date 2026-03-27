import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Unit } from './unit.entity';
import { Tenant } from './tenant.entity';
import { Landlord } from './landlord.entity';

export enum LeaseStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  TERMINATED = 'terminated',
  PENDING = 'pending',
}

@Entity('leases')
@Index(['end_date', 'status'])
export class Lease {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  unit_id: string;

  @ManyToOne(() => Unit, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unit_id' })
  unit: Unit;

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
  @Column({ type: 'date' })
  start_date: string;

  @ApiProperty()
  @Column({ type: 'date' })
  end_date: string;

  @ApiProperty()
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  monthly_rent: string;

  @ApiProperty()
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  deposit_amount: string;

  @ApiProperty({ required: false })
  @Column({ type: 'date', nullable: true })
  deposit_paid_at: string;

  @ApiProperty()
  @Column({ type: 'int' })
  rent_due_day: number;

  @ApiProperty({ enum: LeaseStatus })
  @Column({ type: 'enum', enum: LeaseStatus, default: LeaseStatus.PENDING })
  status: LeaseStatus;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  document_url: string;

  @ApiProperty({ required: false })
  @Column({ type: 'text', nullable: true })
  notes: string;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updated_at: Date;
}
