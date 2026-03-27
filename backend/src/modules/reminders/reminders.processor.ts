import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reminder, ReminderStatus, ReminderType } from '../../entities/reminder.entity';
import { EmailService } from '../../common/services/email.service';
import { Lease } from '../../entities/lease.entity';

export interface ReminderJobData {
  reminderId: string;
  to: string;
  type: ReminderType;
  body: string;
  params?: Record<string, string>;
}

@Processor('reminder-queue')
export class RemindersProcessor {
  constructor(
    @InjectRepository(Reminder) private reminderRepo: Repository<Reminder>,
    private emailService: EmailService,
  ) {}

  @Process('send-reminder')
  async handleSendReminder(job: Job<ReminderJobData>) {
    const { reminderId, to, type, body, params } = job.data;
    try {
      if (type === ReminderType.RENT_DUE && params) {
        await this.emailService.sendRentDueReminder(
          to,
          params.tenantName,
          params.amount,
          params.dueDate,
          params.unitNumber,
        );
      } else if (type === ReminderType.LEASE_EXPIRY && params) {
        await this.emailService.sendLeaseExpiryReminder(
          to,
          params.landlordName,
          params.tenantName,
          params.unitNumber,
          params.endDate,
        );
      } else {
        await this.emailService.sendCustom(to, 'RentFlow Reminder', body);
      }

      if (reminderId) {
        await this.reminderRepo.update(reminderId, {
          status: ReminderStatus.SENT,
          sent_at: new Date(),
        });
      }
    } catch (err) {
      if (reminderId) {
        await this.reminderRepo.update(reminderId, { status: ReminderStatus.FAILED });
      }
      throw err;
    }
  }
}
