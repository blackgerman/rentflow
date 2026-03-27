import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Landlord } from './landlord.entity';

@Entity('tenants')
export class Tenant {
  @ApiProperty()
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  landlord_id: string;

  @ManyToOne(() => Landlord, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'landlord_id' })
  landlord: Landlord;

  @ApiProperty()
  @Column({ unique: true })
  email: string;

  @Exclude()
  @Column()
  password_hash: string;

  @ApiProperty()
  @Column()
  full_name: string;

  @ApiProperty()
  @Column()
  phone: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  national_id: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  emergency_contact_name: string;

  @ApiProperty({ required: false })
  @Column({ nullable: true })
  emergency_contact_phone: string;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updated_at: Date;
}
