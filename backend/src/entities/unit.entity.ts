import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Property } from './property.entity';

export enum UnitStatus {
  VACANT = 'vacant',
  OCCUPIED = 'occupied',
  MAINTENANCE = 'maintenance',
}

@Entity('units')
export class Unit {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  property_id: string;

  @ManyToOne(() => Property, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'property_id' })
  property: Property;

  @ApiProperty()
  @Column()
  unit_number: string;

  @ApiProperty({ required: false })
  @Column({ type: 'int', nullable: true })
  floor: number;

  @ApiProperty()
  @Column({ type: 'int' })
  bedrooms: number;

  @ApiProperty()
  @Column({ type: 'int' })
  bathrooms: number;

  @ApiProperty({ required: false })
  @Column({ type: 'float', nullable: true })
  area_sqm: number;

  @ApiProperty()
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  base_rent: string;

  @ApiProperty({ enum: UnitStatus })
  @Column({ type: 'enum', enum: UnitStatus, default: UnitStatus.VACANT })
  status: UnitStatus;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updated_at: Date;
}
