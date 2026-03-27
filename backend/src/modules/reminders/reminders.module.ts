import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { RemindersController } from './reminders.controller';
import { RemindersService } from './reminders.service';
import { RemindersProcessor } from './reminders.processor';
import { Reminder } from '../../entities/reminder.entity';
import { Lease } from '../../entities/lease.entity';
import { Landlord } from '../../entities/landlord.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Reminder, Lease, Landlord]),
    BullModule.registerQueue({ name: 'reminder-queue' }),
  ],
  controllers: [RemindersController],
  providers: [RemindersService, RemindersProcessor],
  exports: [RemindersService],
})
export class RemindersModule {}
