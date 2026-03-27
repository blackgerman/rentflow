import {
  Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RemindersService } from './reminders.service';
import { CreateReminderDto, UpdateReminderDto } from './dto/reminder.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Reminders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reminders')
export class RemindersController {
  constructor(private service: RemindersService) {}

  @Get()
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() pagination: PaginationDto) {
    return this.service.findAll(landlordId, pagination);
  }

  @Post()
  create(@CurrentUser('landlord_id') landlordId: string, @Body() dto: CreateReminderDto) {
    return this.service.create(landlordId, dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.findOne(id, landlordId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Body() dto: UpdateReminderDto,
  ) {
    return this.service.update(id, landlordId, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }

  @Post(':id/send-now')
  @ApiOperation({ summary: 'Send reminder immediately' })
  sendNow(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.sendNow(id, landlordId);
  }
}
