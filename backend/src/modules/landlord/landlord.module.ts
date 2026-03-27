import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LandlordController } from './landlord.controller';
import { LandlordService } from './landlord.service';
import { Landlord } from '../../entities/landlord.entity';
import { Payment } from '../../entities/payment.entity';
import { Property } from '../../entities/property.entity';
import { Unit } from '../../entities/unit.entity';
import { MaintenanceRequest } from '../../entities/maintenance-request.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Landlord, Payment, Property, Unit, MaintenanceRequest])],
  controllers: [LandlordController],
  providers: [LandlordService],
})
export class LandlordModule {}
