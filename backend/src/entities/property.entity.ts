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
import { Landlord } from './landlord.entity';

export enum PropertyType {
  APARTMENT_BUILDING = 'apartment_building',
  HOUSE = 'house',
  CONDO = 'condo',
  COMMERCIAL = 'commercial',
}

@Entity('properties')
export class Property {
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
  name: string;

  @ApiProperty()
  @Column()
  address: string;

  @ApiProperty()
  @Column()
  city: string;

  @ApiProperty()
  @Column()
  country: string;

  @ApiProperty()
  @Column()
  postal_code: string;

  @ApiProperty({ required: false })
  @Column({ type: 'float', nullable: true })
  latitude: number;

  @ApiProperty({ required: false })
  @Column({ type: 'float', nullable: true })
  longitude: number;

  @ApiProperty({ enum: PropertyType })
  @Column({ type: 'enum', enum: PropertyType })
  property_type: PropertyType;

  @ApiProperty()
  @Column({ type: 'int' })
  total_units: number;

  @ApiProperty({ required: false })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  cover_image_url: string;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updated_at: Date;
}
