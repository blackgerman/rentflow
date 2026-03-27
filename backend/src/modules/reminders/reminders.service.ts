import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Cron } from '@nestjs/schedule';
import { Reminder, ReminderStatus, ReminderType, ReminderChannel } from '../../entities/reminder.entity';
import { Lease, LeaseStatus } from '../../entities/lease.entity';
import { Landlord } from '../../entities/landlord.entity';
import { CreateReminderDto, UpdateReminderDto } from './dto/reminder.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { ReminderJobData } from './reminders.processor';

@Injectable()
export class RemindersService {
  constructor(
    @InjectRepository(Reminder) private reminderRepo: Repository<Reminder>,
    @InjectRepository(Lease) private leaseRepo: Repository<Lease>,
    @InjectRepository(Landlord) private landlordRepo: Repository<Landlord>,
    @InjectQueue('reminder-queue') private reminderQueue: Queue,
  ) {}

  async findAll(landlordId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.reminderRepo.findAndCount({
      where: { landlord_id: landlordId },
      order: { send_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async findOne(id: string, landlordId: string): Promise<Reminder> {
    const reminder = await this.reminderRepo.findOne({
      where: { id, landlord_id: landlordId },
      relations: ['lease', 'lease.tenant', 'lease.unit'],
    });
    if (!reminder) throw new NotFoundException('Reminder not found');
    return reminder;
  }

  async create(landlordId: string, dto: CreateReminderDto): Promise<Reminder> {
    const reminder = this.reminderRepo.create({
      ...dto,
      landlord_id: landlordId,
      channel: dto.channel || ReminderChannel.EMAIL,
    });
    return this.reminderRepo.save(reminder);
  }

  async update(id: string, landlordId: string, dto: UpdateReminderDto): Promise<Reminder> {
    const reminder = await this.findOne(id, landlordId);
    Object.assign(reminder, dto);
    return this.reminderRepo.save(reminder);
  }

  async remove(id: string, landlordId: string): Promise<void> {
    const reminder = await this.findOne(id, landlordId);
    await this.reminderRepo.remove(reminder);
  }

  async sendNow(id: string, landlordId: string): Promise<Reminder> {
    const reminder = await this.findOne(id, landlordId);
    const landlord = await this.landlordRepo.findOne({ where: { id: landlordId } });

    // TODO: SMS reminders — v2 (Twilio integration for ReminderChannel.SMS / ReminderChannel.BOTH)

    const jobData: ReminderJobData = {
      reminderId: reminder.id,
      to: landlord.email,
      type: reminder.type,
      body: reminder.message_body,
    };

    if (reminder.lease) {
      jobData.params = {
        tenantName: reminder.lease.tenant?.full_name || '',
        amount: reminder.lease.monthly_rent,
        dueDate: reminder.send_at.toISOString().split('T')[0],
        unitNumber: reminder.lease.unit?.unit_number || '',
        landlordName: landlord.full_name,
        endDate: reminder.lease.end_date,
      };
    }

    await this.reminderQueue.add('send-reminder', jobData);
    return reminder;
  }

  // Weekly cron every Monday at 08:00 — queue lease expiry reminders for leases expiring in 30 days
  @Cron('0 8 * * 1')
  async queueLeaseExpiryReminders() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + 30);

    const leases = await this.leaseRepo
      .createQueryBuilder('l')
      .leftJoinAndSelect('l.tenant', 'tenant')
      .leftJoinAndSelect('l.unit', 'unit')
      .leftJoinAndSelect('l.landlord', 'landlord')
      .where('l.status = :status', { status: LeaseStatus.ACTIVE })
      .andWhere('l.end_date <= :cutoff', { cutoff: cutoff.toISOString().split('T')[0] })
      .andWhere('l.end_date >= :today', { today: new Date().toISOString().split('T')[0] })
      .getMany();

    for (const lease of leases) {
      const reminder = await this.reminderRepo.save(
        this.reminderRepo.create({
          landlord_id: lease.landlord_id,
          lease_id: lease.id,
          type: ReminderType.LEASE_EXPIRY,
          channel: ReminderChannel.EMAIL,
          send_at: new Date(),
          message_body: `Lease for ${lease.tenant?.full_name} at unit ${lease.unit?.unit_number} expires on ${lease.end_date}.`,
        }),
      );

      await this.reminderQueue.add('send-reminder', {
        reminderId: reminder.id,
        to: lease.landlord?.email,
        type: ReminderType.LEASE_EXPIRY,
        body: reminder.message_body,
        params: {
          landlordName: lease.landlord?.full_name || '',
          tenantName: lease.tenant?.full_name || '',
          unitNumber: lease.unit?.unit_number || '',
          endDate: lease.end_date,
        },
      } as ReminderJobData);
    }
  }
}
