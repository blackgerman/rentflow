import { Controller, Get, Patch, Post, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';
import { PaginationDto } from '../../common/dto/pagination.dto';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private service: NotificationsService) {}

  @Get()
  findAll(@CurrentUser('id') id: string, @Query() pagination: PaginationDto) {
    return this.service.findAll(id, pagination);
  }

  @Patch(':id/read')
  markRead(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.service.markRead(id, userId);
  }

  @Post('read-all')
  markAllRead(@CurrentUser('id') id: string) {
    return this.service.markAllRead(id);
  }

  @Post('device-token')
  @ApiOperation({ summary: 'Save FCM device token' })
  saveDeviceToken(@CurrentUser('id') id: string, @Body('token') token: string) {
    return this.service.saveDeviceToken(id, token);
  }
}
