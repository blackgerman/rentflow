import {
  Controller, Get, Post, Delete, Param, Query, UseGuards,
  UseInterceptors, UploadedFile, Body, Redirect, Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiConsumes } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { DocumentsService } from './documents.service';
import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class DocumentFilterDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  entityId?: string;
}

@ApiTags('Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private service: DocumentsService) {}

  @Get()
  findAll(@CurrentUser('landlord_id') landlordId: string, @Query() query: DocumentFilterDto) {
    return this.service.findAll(landlordId, query.entityType, query.entityId);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Upload document to MinIO' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @CurrentUser('landlord_id') landlordId: string,
    @Body('entityType') entityType: string,
    @Body('entityId') entityId: string,
    @Body('name') name: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.service.upload(landlordId, entityType, entityId, name, file);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Get presigned download URL (15 min expiry)' })
  async download(
    @Param('id') id: string,
    @CurrentUser('landlord_id') landlordId: string,
    @Res() res: Response,
  ) {
    const url = await this.service.getDownloadUrl(id, landlordId);
    res.redirect(url);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('landlord_id') landlordId: string) {
    return this.service.remove(id, landlordId);
  }
}
