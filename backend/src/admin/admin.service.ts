import { Injectable, NotFoundException } from '@nestjs/common';
import { EventStatus, InvitationStatus, Prisma, RequestStatus, Role, RsvpStatus, TemplateStatus } from '@prisma/client';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { SAFE_USER_SELECT } from '../users/users.service';
import { apiError, ErrorCode } from '../common/errors';
import { PaymentQueryDto, CustomerQueryDto, EventQueryDto, InvitationQueryDto } from './dto';

const DAY = 864e5;

const countBy = <K extends string>(keys: K[], rows: { key: K; n: number }[]) => {
  const out = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  for (const r of rows) out[r.key] = r.n;
  return out;
};

/** Last N days as YYYY-MM-DD buckets (oldest first). */
const dayBuckets = (days: number) => {
  const start = new Date(Date.now() - (days - 1) * DAY);
  start.setHours(0, 0, 0, 0);
  return { start, keys: Array.from({ length: days }, (_, i) => new Date(start.getTime() + i * DAY).toISOString().slice(0, 10)) };
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  // ================================================================ dashboard

  async stats() {
    const since = new Date(Date.now() - 30 * DAY);
    const p = this.prisma;
    const [customers, activeCustomers, newCustomers30d, templatesBy, requestsBy, invitationsBy, eventsBy, guestsBy, responses, upcoming] = await p.$transaction([
      p.user.count({ where: { role: Role.CUSTOMER } }),
      p.user.count({ where: { role: Role.CUSTOMER, isActive: true } }),
      p.user.count({ where: { role: Role.CUSTOMER, createdAt: { gte: since } } }),
      p.template.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      p.templateRequest.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      p.invitation.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      p.event.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      p.guest.groupBy({ by: ['rsvpStatus'], _count: { _all: true }, _sum: { attendingCount: true }, orderBy: { rsvpStatus: 'asc' } }),
      p.rsvpResponse.count(),
      p.event.count({ where: { status: EventStatus.ACTIVE, eventDate: { gte: new Date(), lte: new Date(Date.now() + 30 * DAY) } } }),
    ]);
    const n = (r: { _count?: unknown }) => (r._count as { _all: number })._all;
    const templates = countBy(Object.values(TemplateStatus), templatesBy.map((r) => ({ key: r.status, n: n(r) })));
    const requests = countBy(Object.values(RequestStatus), requestsBy.map((r) => ({ key: r.status, n: n(r) })));
    const invitations = countBy(Object.values(InvitationStatus), invitationsBy.map((r) => ({ key: r.status, n: n(r) })));
    const events = countBy(Object.values(EventStatus), eventsBy.map((r) => ({ key: r.status, n: n(r) })));
    const rsvp = countBy(Object.values(RsvpStatus), guestsBy.map((r) => ({ key: r.rsvpStatus, n: n(r) })));
    const totalGuests = Object.values(rsvp).reduce((a, b) => a + b, 0);
    const expectedAttendees = guestsBy.find((r) => r.rsvpStatus === RsvpStatus.ACCEPTED)?._sum?.attendingCount ?? 0;
    // Pay-to-publish revenue (DEMO payments), in the platform's current currency.
    const { currency } = await this.settings.get();
    const [paid, paid30d] = await Promise.all([
      p.payment.aggregate({ where: { status: 'SUCCEEDED', currency }, _sum: { amount: true }, _count: { _all: true } }),
      p.payment.aggregate({ where: { status: 'SUCCEEDED', currency, createdAt: { gte: since } }, _sum: { amount: true } }),
    ]);

    return {
      customers, activeCustomers, newCustomers30d,
      revenue: { currency, total: paid._sum.amount ?? 0, last30d: paid30d._sum.amount ?? 0, payments: paid._count._all },
      templates: { total: Object.values(templates).reduce((a, b) => a + b, 0), byStatus: templates },
      requests: { total: Object.values(requests).reduce((a, b) => a + b, 0), byStatus: requests, pendingApprovals: requests.PENDING + requests.NEEDS_INFORMATION },
      invitations: { total: Object.values(invitations).reduce((a, b) => a + b, 0), byStatus: invitations, active: invitations.PUBLISHED },
      events: { total: Object.values(events).reduce((a, b) => a + b, 0), byStatus: events, upcoming30d: upcoming },
      rsvp: { totalGuests, byStatus: rsvp, responded: totalGuests - rsvp.PENDING, responseRate: totalGuests ? Math.round(((totalGuests - rsvp.PENDING) / totalGuests) * 100) : 0, expectedAttendees, submissions: responses },
    };
  }

  async dashboardLists() {
    const [pendingRequests, recentCustomers, upcomingEvents, templatesByCategory] = await this.prisma.$transaction([
      this.prisma.templateRequest.findMany({
        where: { status: { in: [RequestStatus.PENDING, RequestStatus.NEEDS_INFORMATION] } },
        orderBy: { createdAt: 'asc' },
        take: 6,
        select: { id: true, eventTitle: true, status: true, createdAt: true, eventDate: true, customer: { select: { name: true } }, template: { select: { name: true, category: { select: { name: true } } } } },
      }),
      this.prisma.user.findMany({ where: { role: Role.CUSTOMER }, orderBy: { createdAt: 'desc' }, take: 5, select: SAFE_USER_SELECT }),
      this.prisma.event.findMany({
        where: { status: EventStatus.ACTIVE, eventDate: { gte: new Date() } },
        orderBy: { eventDate: 'asc' },
        take: 6,
        select: { id: true, title: true, eventDate: true, eventType: true, owner: { select: { name: true } }, invitation: { select: { status: true, slug: true } }, _count: { select: { guests: true } } },
      }),
      this.prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, select: { name: true, slug: true, _count: { select: { templates: true } } } }),
    ]);
    return {
      pendingRequests, recentCustomers, upcomingEvents,
      templatesByCategory: templatesByCategory.map((c) => ({ name: c.name, slug: c.slug, templates: c._count.templates })),
      trends: await this.trends(30),
    };
  }

  /** Daily new invitation websites (customised templates) and RSVP submissions for the last `days` days. */
  async trends(days: number) {
    const { start, keys } = dayBuckets(days);
    const [websites, responses] = await Promise.all([
      this.prisma.$queryRaw<{ day: string; n: bigint }[]>`
        SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::bigint AS n
        FROM invitations WHERE created_at >= ${start} GROUP BY 1`,
      this.prisma.$queryRaw<{ day: string; status: RsvpStatus; n: bigint }[]>`
        SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, status, count(*)::bigint AS n
        FROM rsvp_responses WHERE created_at >= ${start} GROUP BY 1, 2`,
    ]);
    const created = new Map(websites.map((r) => [r.day, Number(r.n)]));
    return keys.map((day) => {
      const row = { date: day, websites: created.get(day) ?? 0, ACCEPTED: 0, DECLINED: 0, MAYBE: 0 };
      for (const r of responses) if (r.day === day && r.status !== RsvpStatus.PENDING) row[r.status as 'ACCEPTED' | 'DECLINED' | 'MAYBE'] = Number(r.n);
      return row;
    });
  }

  // ================================================================ customers

  async listCustomers(q: CustomerQueryDto) {
    const where: Prisma.UserWhereInput = {
      role: Role.CUSTOMER,
      ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { email: { contains: q.q, mode: 'insensitive' } }] } : {}),
      ...(q.status === 'active' ? { isActive: true } : q.status === 'disabled' ? { isActive: false } : q.status === 'unverified' ? { emailVerified: false } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: { ...SAFE_USER_SELECT, lastLoginAt: true, _count: { select: { events: true, templateRequests: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize };
  }

  async getCustomer(id: string) {
    const user = isUUID(id)
      ? await this.prisma.user.findFirst({
          where: { id, role: Role.CUSTOMER },
          select: {
            ...SAFE_USER_SELECT,
            lastLoginAt: true,
            events: {
              orderBy: { createdAt: 'desc' },
              select: { id: true, title: true, status: true, eventDate: true, eventType: true, _count: { select: { guests: true } }, invitation: { select: { id: true, slug: true, status: true, viewCount: true, template: { select: { name: true } } } } },
            },
            templateRequests: {
              orderBy: { createdAt: 'desc' },
              select: { id: true, eventTitle: true, status: true, createdAt: true, reviewedAt: true, template: { select: { name: true } } },
            },
          },
        })
      : null;
    if (!user) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Customer not found.'));
    const activeSessions = await this.prisma.session.count({ where: { userId: id, revokedAt: null, expiresAt: { gt: new Date() } } });
    return { ...user, activeSessions };
  }

  /** Only customers can be toggled here; admin accounts are managed via the seed. */
  async setCustomerActive(id: string, isActive: boolean, revokeSessions: (userId: string) => Promise<void>) {
    await this.getCustomer(id);
    await this.prisma.user.update({ where: { id }, data: { isActive } });
    if (!isActive) await revokeSessions(id);
    return this.getCustomer(id);
  }

  // =================================================================== events

  async listEvents(q: EventQueryDto) {
    const where: Prisma.EventWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.q
        ? { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { owner: { name: { contains: q.q, mode: 'insensitive' } } }, { owner: { email: { contains: q.q, mode: 'insensitive' } } }] }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where,
        orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, title: true, eventType: true, status: true, eventDate: true, venue: true, createdAt: true,
          owner: { select: { id: true, name: true, email: true } },
          invitation: { select: { id: true, slug: true, status: true, viewCount: true, template: { select: { name: true } } } },
          _count: { select: { guests: true } },
        },
      }),
      this.prisma.event.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize };
  }

  // ============================================================== invitations

  async listInvitations(q: InvitationQueryDto) {
    const where: Prisma.InvitationWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.templateId ? { templateId: q.templateId } : {}),
      ...(q.q
        ? { OR: [{ slug: { contains: q.q, mode: 'insensitive' } }, { event: { title: { contains: q.q, mode: 'insensitive' } } }, { event: { owner: { name: { contains: q.q, mode: 'insensitive' } } } }] }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.invitation.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, slug: true, status: true, publishedAt: true, viewCount: true, updatedAt: true,
          template: { select: { id: true, name: true, category: { select: { name: true } } } },
          event: { select: { id: true, title: true, eventDate: true, status: true, owner: { select: { id: true, name: true, email: true } }, _count: { select: { guests: true } } } },
        },
      }),
      this.prisma.invitation.count({ where }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize };
  }

  // ================================================================ payments

  /** Every pay-to-publish payment, newest first, with totals for the current filter. */
  async listPayments(q: PaymentQueryDto) {
    const days = { '7d': 7, '30d': 30, '90d': 90 } as const;
    const where: Prisma.PaymentWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.templateId ? { templateId: q.templateId } : {}),
      ...(q.range && q.range !== 'all' ? { createdAt: { gte: new Date(Date.now() - days[q.range] * DAY) } } : {}),
      ...(q.q
        ? {
            OR: [
              { reference: { contains: q.q, mode: 'insensitive' } },
              { customer: { name: { contains: q.q, mode: 'insensitive' } } },
              { customer: { email: { contains: q.q, mode: 'insensitive' } } },
              { template: { name: { contains: q.q, mode: 'insensitive' } } },
              { invitation: { slug: { contains: q.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const { currency, paymentsEnabled } = await this.settings.get();
    const [items, total, sums, byTemplate] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, reference: true, amount: true, currency: true, method: true, status: true, cardLast4: true, createdAt: true,
          customer: { select: { id: true, name: true, email: true } },
          template: { select: { id: true, name: true, category: { select: { name: true } } } },
          invitation: { select: { id: true, slug: true, status: true, event: { select: { id: true, title: true } } } },
        },
      }),
      this.prisma.payment.count({ where }),
      this.prisma.payment.groupBy({ by: ['currency'], where: { ...where, status: 'SUCCEEDED' }, _sum: { amount: true }, _count: { _all: true }, orderBy: { currency: 'asc' } }),
      this.prisma.payment.groupBy({ by: ['templateId'], where: { ...where, status: 'SUCCEEDED', currency }, _sum: { amount: true }, _count: { _all: true }, orderBy: { _sum: { amount: 'desc' } }, take: 5 }),
    ]);
    const names = new Map((await this.prisma.template.findMany({ where: { id: { in: byTemplate.map((t) => t.templateId) } }, select: { id: true, name: true } })).map((t) => [t.id, t.name]));
    const n = (r: { _count?: unknown }) => (r._count as { _all: number })._all;
    return {
      items, total, page: q.page, pageSize: q.pageSize,
      summary: {
        currency, paymentsEnabled,
        revenue: sums.map((r) => ({ currency: r.currency, amount: r._sum?.amount ?? 0, payments: n(r) })),
        topTemplates: byTemplate.map((r) => ({ templateId: r.templateId, name: names.get(r.templateId) ?? 'Deleted template', amount: r._sum?.amount ?? 0, payments: n(r) })),
      },
    };
  }

  /** Moderation: an admin can take a published invitation offline. */
  async unpublishInvitation(id: string) {
    const inv = isUUID(id) ? await this.prisma.invitation.findUnique({ where: { id } }) : null;
    if (!inv) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Invitation not found.'));
    await this.prisma.invitation.update({ where: { id }, data: { status: InvitationStatus.UNPUBLISHED } });
    return { id, status: InvitationStatus.UNPUBLISHED };
  }

  // ======================================================= guests + analytics

  /**
   * Guest overview per event — AGGREGATES ONLY. Guest names, emails and messages
   * stay private to the host who owns the event.
   */
  async guestOverview(q: EventQueryDto) {
    const where: Prisma.EventWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.q ? { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { owner: { name: { contains: q.q, mode: 'insensitive' } } }] } : {}),
    };
    const [events, total] = await this.prisma.$transaction([
      this.prisma.event.findMany({
        where, orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }], skip: (q.page - 1) * q.pageSize, take: q.pageSize,
        select: { id: true, title: true, eventDate: true, status: true, owner: { select: { name: true } }, invitation: { select: { status: true } } },
      }),
      this.prisma.event.count({ where }),
    ]);
    const grouped = await this.prisma.guest.groupBy({
      by: ['eventId', 'rsvpStatus'], where: { eventId: { in: events.map((e) => e.id) } }, _count: { _all: true }, _sum: { attendingCount: true },
    });
    const items = events.map((e) => {
      const rows = grouped.filter((g) => g.eventId === e.id);
      const byStatus = countBy(Object.values(RsvpStatus), rows.map((r) => ({ key: r.rsvpStatus, n: r._count._all })));
      const totalGuests = Object.values(byStatus).reduce((a, b) => a + b, 0);
      const expected = rows.find((r) => r.rsvpStatus === RsvpStatus.ACCEPTED)?._sum.attendingCount ?? 0;
      return { ...e, totalGuests, byStatus, expectedAttendees: expected, responseRate: totalGuests ? Math.round(((totalGuests - byStatus.PENDING) / totalGuests) * 100) : 0 };
    });
    return { items, total, page: q.page, pageSize: q.pageSize };
  }

  async rsvpAnalytics() {
    const [stats, trend, byCategory, topEvents, sources] = await Promise.all([
      this.stats(),
      this.trends(30),
      this.prisma.$queryRaw<{ category: string | null; status: RsvpStatus; n: bigint }[]>`
        SELECT e.event_type AS category, g.rsvp_status AS status, count(*)::bigint AS n
        FROM guests g JOIN events e ON e.id = g.event_id GROUP BY 1, 2`,
      this.prisma.$queryRaw<{ id: string; title: string; owner: string; guests: bigint; responded: bigint; attending: bigint | null }[]>`
        SELECT e.id, e.title, u.name AS owner, count(g.id)::bigint AS guests,
               count(g.id) FILTER (WHERE g.rsvp_status <> 'PENDING')::bigint AS responded,
               sum(g.attending_count) FILTER (WHERE g.rsvp_status = 'ACCEPTED')::bigint AS attending
        FROM events e JOIN users u ON u.id = e.owner_id LEFT JOIN guests g ON g.event_id = e.id
        GROUP BY e.id, e.title, u.name HAVING count(g.id) > 0 ORDER BY responded DESC, guests DESC LIMIT 8`,
      this.prisma.rsvpResponse.groupBy({ by: ['source'], _count: { _all: true } }),
    ]);
    const categories = new Map<string, Record<RsvpStatus, number>>();
    for (const r of byCategory) {
      const key = r.category ?? 'other';
      const row = categories.get(key) ?? { PENDING: 0, ACCEPTED: 0, DECLINED: 0, MAYBE: 0 };
      row[r.status] = Number(r.n);
      categories.set(key, row);
    }
    return {
      totals: stats.rsvp,
      trend,
      byCategory: [...categories.entries()].map(([category, byStatus]) => ({ category, byStatus })),
      topEvents: topEvents.map((e) => ({ ...e, guests: Number(e.guests), responded: Number(e.responded), attending: Number(e.attending ?? 0) })),
      sources: sources.map((s) => ({ source: s.source, count: s._count._all })),
    };
  }
}
