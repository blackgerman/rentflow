import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, IsDateString } from 'class-validator';
import { ReminderChannel, ReminderType } from '../../../entities/reminder.entity';

export class CreateReminderDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  lease_id?: string;

  @ApiProperty({ enum: ReminderType })
  @IsEnum(ReminderType)
  type: ReminderType;

  @ApiProperty({ required: false, enum: ReminderChannel })
  @IsOptional()
  @IsEnum(ReminderChannel)
  channel?: ReminderChannel;

  @ApiProperty()
  @IsDateString()
  send_at: string;

  @ApiProperty()
  @IsString()
  message_body: string;
}

export class UpdateReminderDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  send_at?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  message_body?: string;

  @ApiProperty({ required: false, enum: ReminderChannel })
  @IsOptional()
  @IsEnum(ReminderChannel)
  channel?: ReminderChannel;
}
