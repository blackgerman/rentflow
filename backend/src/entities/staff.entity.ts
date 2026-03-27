import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Landlord } from './landlord.entity';

export enum StaffRole {
  MANAGER = 'manager',
  VIEWER = 'viewer',
}

@Entity('staff')
export class Staff {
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

  @ApiProperty({ enum: StaffRole })
  @Column({ type: 'enum', enum: StaffRole })
  role: StaffRole;

  @ApiProperty()
  @CreateDateColumn()
  created_at: Date;
}
