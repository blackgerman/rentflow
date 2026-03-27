import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UnitsService } from './units.service';
import { CreateUnitDto, UpdateUnitDto, UpdateUnitStatusDto } from './dto/unit.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Units')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('units')
export class UnitsController {
  constructor(private service: UnitsService) {}

  @Get()
  @ApiOperation({ summary: 'List units' })
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() pagination: PaginationDto) {
    return this.service.findAll(landlordId, pagination);
  }

  @Post()
  @ApiOperation({ summary: 'Create unit' })
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreateUnitDto) {
    return this.service.create(landlordId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get unit' })
  findOne(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.findOne(id, landlordId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update unit' })
  update(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdateUnitDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete unit' })
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update unit status' })
  updateStatus(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdateUnitStatusDto,
  ) {
    return this.service.updateStatus(id, landlordId, dto);
  }
}
