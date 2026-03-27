import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification, RecipientType } from '../../entities/notification.entity';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class NotificationsService {
  constructor(@InjectRepository(Notification) private notifRepo: Repository<Notification>) {}

  async findAll(recipientId: string, pagination: PaginationDto) {
    const { page = 1, limit = 20 } = pagination;
    const [data, total] = await this.notifRepo.findAndCount({
      where: { recipient_id: recipientId },
      order: { read_at: 'ASC', created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return paginate(data, total, page, limit);
  }

  async markRead(id: string, recipientId: string): Promise<Notification> {
    const notif = await this.notifRepo.findOne({ where: { id, recipient_id: recipientId } });
    if (notif) {
      notif.read_at = new Date();
      return this.notifRepo.save(notif);
    }
    return notif;
  }

  async markAllRead(recipientId: string): Promise<void> {
    await this.notifRepo
      .createQueryBuilder()
      .update(Notification)
      .set({ read_at: new Date() })
      .where('recipient_id = :recipientId AND read_at IS NULL', { recipientId })
      .execute();
  }

  async saveDeviceToken(recipientId: string, token: string): Promise<{ ok: boolean }> {
    // TODO: integrate with FCM — v2
    console.log(`FCM token for ${recipientId}: ${token}`);
    return { ok: true };
  }

  async createNotification(
    recipientId: string,
    recipientType: RecipientType,
    title: string,
    body: string,
  ): Promise<Notification> {
    const notif = this.notifRepo.create({ recipient_id: recipientId, recipient_type: recipientType, title, body });
    return this.notifRepo.save(notif);
  }
}
