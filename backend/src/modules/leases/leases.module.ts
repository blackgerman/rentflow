import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeasesController } from './leases.controller';
import { LeasesService } from './leases.service';
import { Lease } from '../../entities/lease.entity';
import { Unit } from '../../entities/unit.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Lease, Unit])],
  controllers: [LeasesController],
  providers: [LeasesService],
  exports: [LeasesService],
})
export class LeasesModule {}
