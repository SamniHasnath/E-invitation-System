import { Body, Controller, Get, Param, Patch, Put, Query } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user';
import { AdminService } from './admin.service';
import { SettingsService } from '../settings/settings.service';
import { SessionService } from '../auth/session.service';
import { CustomerQueryDto, CustomerStatusDto, EventQueryDto, InvitationQueryDto, PaymentQueryDto, UpdateSettingsDto } from './dto';

/**
 * Every route here is ADMIN-only, enforced server-side by the global RolesGuard.
 * Templates / categories live in AdminTemplatesController, requests in AdminRequestsController,
 * media in AdminMediaController — all under /api/admin.
 */
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly settings: SettingsService,
    private readonly sessions: SessionService,
  ) {}

  @Get('dashboard')
  async dashboard(@CurrentUser() user: AuthUser) {
    const [stats, lists] = await Promise.all([this.admin.stats(), this.admin.dashboardLists()]);
    return { admin: { name: user.name, email: user.email }, stats, ...lists };
  }

  // ------------------------------------------------------------ customers
  @Get('customers')
  customers(@Query() q: CustomerQueryDto) {
    return this.admin.listCustomers(q);
  }

  @Get('customers/:id')
  customer(@Param('id') id: string) {
    return this.admin.getCustomer(id);
  }

  /** Disabling a customer also signs them out everywhere immediately. */
  @Patch('customers/:id/status')
  setCustomerStatus(@Param('id') id: string, @Body() dto: CustomerStatusDto) {
    return this.admin.setCustomerActive(id, dto.isActive, (uid) => this.sessions.revokeAllForUser(uid, 'disabled_by_admin'));
  }

  // --------------------------------------------------- events & invitations
  @Get('events')
  events(@Query() q: EventQueryDto) {
    return this.admin.listEvents(q);
  }

  @Get('invitations')
  invitations(@Query() q: InvitationQueryDto) {
    return this.admin.listInvitations(q);
  }

  /** Moderation: take an invitation website offline. */
  @Patch('invitations/:id/unpublish')
  unpublish(@Param('id') id: string) {
    return this.admin.unpublishInvitation(id);
  }

  // ------------------------------------------------------------- payments
  /** Pay-to-publish payments (demo checkout) with revenue totals. */
  @Get('payments')
  payments(@Query() q: PaymentQueryDto) {
    return this.admin.listPayments(q);
  }

  // ------------------------------------------------- guests & RSVP analytics
  /** Aggregated per event — no personal guest data. */
  @Get('guests')
  guests(@Query() q: EventQueryDto) {
    return this.admin.guestOverview(q);
  }

  @Get('analytics')
  analytics() {
    return this.admin.rsvpAnalytics();
  }

  // ------------------------------------------------------------- settings
  @Get('settings')
  getSettings() {
    return this.settings.get();
  }

  @Put('settings')
  updateSettings(@Body() dto: UpdateSettingsDto) {
    return this.settings.update(dto);
  }
}
