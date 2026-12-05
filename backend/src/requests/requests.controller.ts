import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user';
import { RequestsService } from './requests.service';
import { CreateRequestDto, RequestMessageDto, RequestQueryDto, ReviewRequestDto, UpdateRequestDto } from './dto';

/** Customer side: every lookup is scoped to the signed-in customer (others' requests → 404). */
@Roles(Role.CUSTOMER)
@Controller('template-requests')
export class CustomerRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  list(@CurrentUser('id') userId: string) {
    return this.requests.listMine(userId);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateRequestDto) {
    return this.requests.create(user, dto);
  }

  @Get(':id')
  get(@Param('id') id: string, @CurrentUser('id') userId: string) {
    return this.requests.getMine(id, userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: UpdateRequestDto) {
    return this.requests.update(id, user, dto);
  }

  /** Reply / provide additional information. */
  @Post(':id/messages')
  message(@Param('id') id: string, @CurrentUser() user: AuthUser, @Body() dto: RequestMessageDto) {
    return this.requests.message(id, user, dto.message);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.requests.cancel(id, user);
  }
}

/** Admin side of the approval workflow. */
@Roles(Role.ADMIN)
@Controller('admin/template-requests')
export class AdminRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Get()
  list(@Query() q: RequestQueryDto) {
    return this.requests.adminList(q);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.requests.adminDetail(id);
  }

  /** Approve, reject or request more information (note required for the last two). */
  @Patch(':id/status')
  review(@Param('id') id: string, @CurrentUser() admin: AuthUser, @Body() dto: ReviewRequestDto) {
    return this.requests.review(id, admin, dto.status, dto.message);
  }

  /** Internal note — visible to admins only. */
  @Post(':id/notes')
  note(@Param('id') id: string, @CurrentUser() admin: AuthUser, @Body() dto: RequestMessageDto) {
    return this.requests.adminNote(id, admin, dto.message, true);
  }

  /** Message shown to (and emailed to) the customer. */
  @Post(':id/messages')
  message(@Param('id') id: string, @CurrentUser() admin: AuthUser, @Body() dto: RequestMessageDto) {
    return this.requests.adminNote(id, admin, dto.message, false);
  }
}
