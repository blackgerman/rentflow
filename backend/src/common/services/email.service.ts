import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  constructor(private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.get('SMTP_HOST'),
      port: Number(config.get('SMTP_PORT')) || 587,
      auth:
        config.get('SMTP_USER')
          ? { user: config.get('SMTP_USER'), pass: config.get('SMTP_PASS') }
          : undefined,
    });
  }

  private rentDueTemplate(tenantName: string, amount: string, dueDate: string, unitNumber: string) {
    return `Hi ${tenantName}, your rent of ${amount} is due on ${dueDate} for unit ${unitNumber}.`;
  }

  private leaseExpiryTemplate(landlordName: string, tenantName: string, unitNumber: string, endDate: string) {
    return `Hi ${landlordName}, lease for ${tenantName} at unit ${unitNumber} expires on ${endDate}.`;
  }

  async sendRentDueReminder(
    to: string,
    tenantName: string,
    amount: string,
    dueDate: string,
    unitNumber: string,
  ) {
    const body = this.rentDueTemplate(tenantName, amount, dueDate, unitNumber);
    await this.send(to, 'Rent Due Reminder', body);
  }

  async sendLeaseExpiryReminder(
    to: string,
    landlordName: string,
    tenantName: string,
    unitNumber: string,
    endDate: string,
  ) {
    const body = this.leaseExpiryTemplate(landlordName, tenantName, unitNumber, endDate);
    await this.send(to, 'Lease Expiry Notice', body);
  }

  async sendCustom(to: string, subject: string, body: string) {
    await this.send(to, subject, body);
  }

  async send(to: string, subject: string, text: string) {
    try {
      await this.transporter.sendMail({
        from: this.config.get('SMTP_FROM') || 'noreply@rentflow.app',
        to,
        subject,
        text,
      });
    } catch (err) {
      this.logger.error(`Failed to send email to ${to}: ${err.message}`);
      throw err;
    }
  }
}
