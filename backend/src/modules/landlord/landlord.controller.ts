import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { LandlordService, UpdateLandlordDto } from './landlord.service';

@ApiTags('Landlord')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('landlord')
export class LandlordController {
  constructor(private service: LandlordService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current landlord profile' })
  getMe(@CurrentUser('id') id: string) {
    return this.service.getMe(id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update current landlord profile' })
  updateMe(@CurrentUser('id') id: string, @Body() dto: UpdateLandlordDto) {
    return this.service.updateMe(id, dto);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get landlord dashboard stats' })
  getStats(@CurrentUser('landlord_id') landlordId: string) {
    return this.service.getStats(landlordId);
  }
}
