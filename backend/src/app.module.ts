import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { ScheduleModule } from '@nestjs/schedule';

import { Landlord } from './entities/landlord.entity';
import { Staff } from './entities/staff.entity';
import { Property } from './entities/property.entity';
import { Unit } from './entities/unit.entity';
import { Tenant } from './entities/tenant.entity';
import { Lease } from './entities/lease.entity';
import { Payment } from './entities/payment.entity';
import { MaintenanceRequest } from './entities/maintenance-request.entity';
import { Document } from './entities/document.entity';
import { Reminder } from './entities/reminder.entity';
import { Notification } from './entities/notification.entity';

import { AuthModule } from './modules/auth/auth.module';
import { LandlordModule } from './modules/landlord/landlord.module';
import { PropertiesModule } from './modules/properties/properties.module';
import { UnitsModule } from './modules/units/units.module';
import { TenantsModule } from './modules/tenants/tenants.module';
import { LeasesModule } from './modules/leases/leases.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { RemindersModule } from './modules/reminders/reminders.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { TenantPortalModule } from './modules/tenant-portal/tenant-portal.module';
import { CommonModule } from './common/common.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        url: config.get('DATABASE_URL'),
        entities: [
          Landlord,
          Staff,
          Property,
          Unit,
          Tenant,
          Lease,
          Payment,
          MaintenanceRequest,
          Document,
          Reminder,
          Notification,
        ],
        synchronize: true,
        logging: false,
      }),
      inject: [ConfigService],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => ({
        redis: config.get('REDIS_URL'),
      }),
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    CommonModule,
    AuthModule,
    LandlordModule,
    PropertiesModule,
    UnitsModule,
    TenantsModule,
    LeasesModule,
    PaymentsModule,
    MaintenanceModule,
    DocumentsModule,
    RemindersModule,
    NotificationsModule,
    TenantPortalModule,
  ],
})
export class AppModule {}
