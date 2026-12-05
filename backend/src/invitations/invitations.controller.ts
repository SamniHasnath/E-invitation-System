import { BadRequestException, Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user';
import { apiError, ErrorCode } from '../common/errors';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto, DemoPaymentDto, SlugCheckDto, UpdateInvitationDto } from './dto';

/** Customer invitation websites. Ownership is part of every query (others' → 404). */
@Roles(Role.CUSTOMER)
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Get()
  list(@CurrentUser('id') userId: string) {
    return this.invitations.listMine(userId);
  }

  /** "Customize design": create the event + invitation website straight from a published template. */
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateInvitationDto) {
    if (dto.templateId) return this.invitations.createFromTemplate(user, dto.templateId);
    if (dto.requestId) return this.invitations.createFromRequest(user, dto.requestId);
    throw new BadRequestException(apiError(ErrorCode.VALIDATION_FAILED, 'Please choose a template.'));
  }

  @Get('slug-check')
  slugCheck(@CurrentUser('id') userId: string, @Query() q: SlugCheckDto, @Query('invitationId') invitationId?: string) {
    return this.invitations.checkSlug(q.slug, userId, invitationId || undefined);
  }

  @Get(':id')
  get(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.invitations.getMine(id, userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: UpdateInvitationDto) {
    return this.invitations.update(id, user, dto);
  }

  /** Full website render of the (possibly unpublished) invitation. */
  @Get(':id/preview')
  preview(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.invitations.preview(id, userId);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  publish(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.invitations.publish(id, userId);
  }

  /** DEMO payment: charges the template price, then publishes. */
  @Post(':id/pay')
  @HttpCode(HttpStatus.OK)
  pay(@Param('id') id: string, @CurrentUser('id') userId: string, @Body() dto: DemoPaymentDto) {
    return this.invitations.payAndPublish(id, userId, dto);
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  unpublish(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.invitations.unpublish(id, userId);
  }
}
