import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { Event, MediaScope, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { EventOwnerGuard } from '../events/guards/event-owner.guard';
import { OwnedEvent } from '../events/owned-event.decorator';
import { PaginationDto } from '../admin/pagination.dto';
import { MediaService } from './media.service';

/** Multipart hard ceiling; the configured UPLOAD_MAX_MB is enforced by UploadsService. */
const UPLOAD = FileInterceptor('file', { storage: memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 5 } });

/** Customer photos for one of their events (ownership checked by EventOwnerGuard). */
@Roles(Role.CUSTOMER)
@UseGuards(EventOwnerGuard)
@Controller('events/:eventId/media')
export class EventMediaController {
  constructor(private readonly media: MediaService) {}

  @Get()
  list(@OwnedEvent() event: Event) {
    return this.media.listForEvent(event);
  }

  @Post()
  @UseInterceptors(UPLOAD)
  upload(@OwnedEvent() event: Event, @CurrentUser('id') userId: string, @UploadedFile() file: Express.Multer.File) {
    return this.media.uploadForEvent(event, userId, file);
  }

  @Delete(':mediaId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@OwnedEvent() event: Event, @Param('mediaId') mediaId: string) {
    return this.media.removeFromEvent(event, mediaId);
  }
}

class AdminMediaQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(MediaScope)
  scope?: MediaScope;

  @IsOptional() @IsUUID()
  templateId?: string;
}

class AdminUploadDto {
  @IsEnum(MediaScope)
  scope: MediaScope;

  @IsOptional() @Transform(({ value }) => value || undefined) @IsUUID()
  templateId?: string;
}

@Roles(Role.ADMIN)
@Controller('admin/media')
export class AdminMediaController {
  constructor(private readonly media: MediaService) {}

  @Get()
  list(@Query() q: AdminMediaQueryDto) {
    return this.media.adminList(q);
  }

  @Post()
  @UseInterceptors(UPLOAD)
  upload(@CurrentUser('id') adminId: string, @UploadedFile() file: Express.Multer.File, @Body() dto: AdminUploadDto) {
    return this.media.adminUpload(adminId, file, dto.scope, dto.templateId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.media.adminRemove(id);
  }
}
