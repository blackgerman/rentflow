import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PropertiesService } from './properties.service';
import { CreatePropertyDto, UpdatePropertyDto } from './dto/property.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Properties')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('properties')
export class PropertiesController {
  constructor(private service: PropertiesService) {}

  @Get()
  @ApiOperation({ summary: 'List all properties' })
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() pagination: PaginationDto) {
    return this.service.findAll(landlordId, pagination);
  }

  @Post()
  @ApiOperation({ summary: 'Create property' })
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreatePropertyDto) {
    return this.service.create(landlordId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get property by id' })
  findOne(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.findOne(id, landlordId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update property' })
  update(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdatePropertyDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete property' })
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Get(':id/units')
  @ApiOperation({ summary: 'Get units for property' })
  getUnits(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.getUnits(id, landlordId);
  }

  @Get(':id/stats')
  @ApiOperation({ summary: 'Get property stats' })
  getStats(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.getStats(id, landlordId);
  }
}
