import { Controller, Get, Query } from '@nestjs/common';
import { IsOptional, IsUUID } from 'class-validator';
import { InvitationStatus, RequestStatus, Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUser } from '../common/types/auth-user';
import { EventsService } from '../events/events.service';
import { PrismaService } from '../prisma/prisma.service';

class AnalyticsQueryDto {
  @IsOptional() @IsUUID()
  eventId?: string;
}

/** CUSTOMER-only. Every query is scoped by the authenticated user's id. */
@Roles(Role.CUSTOMER)
@Controller('customer')
export class CustomerController {
  constructor(
    private readonly events: EventsService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('dashboard')
  async dashboard(@CurrentUser() user: AuthUser) {
    const [{ totals }, events, requests, invitations] = await Promise.all([
      this.events.analyticsForOwner(user.id),
      this.events.listForOwner(user.id),
      this.prisma.templateRequest.groupBy({ by: ['status'], where: { customerId: user.id }, _count: { _all: true } }),
      this.prisma.invitation.groupBy({ by: ['status'], where: { event: { ownerId: user.id } }, _count: { _all: true } }),
    ]);
    const req = (s: RequestStatus) => requests.find((r) => r.status === s)?._count._all ?? 0;
    const inv = (s: InvitationStatus) => invitations.find((r) => r.status === s)?._count._all ?? 0;
    const readyToCreate = await this.prisma.templateRequest.count({ where: { customerId: user.id, status: RequestStatus.APPROVED, eventId: null } });
    const now = Date.now();
    const upcoming = events.filter((e) => e.status === 'ACTIVE' && (!e.eventDate || new Date(e.eventDate).getTime() >= now)).slice(0, 4);
    return {
      customer: { name: user.name, email: user.email, emailVerified: user.emailVerified },
      stats: {
        events: totals.events,
        invitations: invitations.reduce((a, r) => a + r._count._all, 0),
        publishedInvitations: inv(InvitationStatus.PUBLISHED),
        pendingRequests: req(RequestStatus.PENDING) + req(RequestStatus.NEEDS_INFORMATION),
        needsInformation: req(RequestStatus.NEEDS_INFORMATION),
        approvedRequests: req(RequestStatus.APPROVED),
        readyToCreate,
        guests: totals.totalGuests,
        accepted: totals.byStatus.ACCEPTED,
        declined: totals.byStatus.DECLINED,
        maybe: totals.byStatus.MAYBE,
        pending: totals.byStatus.PENDING,
        expectedAttendees: totals.expectedAttendees,
        responseRate: totals.responseRate,
        views: totals.views,
      },
      upcomingEvents: upcoming.map(({ id, title, eventType, eventDate, venue, status, guestCount, invitation }) => ({
        id, title, eventType, eventDate, venue, status, guestCount, invitation: invitation ? { id: invitation.id, slug: invitation.slug, status: invitation.status } : null,
      })),
    };
  }

  /** RSVP analytics across the customer's events, or one owned event (?eventId=). */
  @Get('analytics')
  analytics(@CurrentUser('id') userId: string, @Query() q: AnalyticsQueryDto) {
    return this.events.analyticsForOwner(userId, q.eventId);
  }
}
