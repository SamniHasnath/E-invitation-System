import { ForbiddenException, Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { Event, Guest, Prisma, RsvpSource, RsvpStatus } from '@prisma/client';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { UploadsService } from '../uploads/uploads.service';
import { InviteLinkService } from '../guests/invite-link.service';
import { apiError, ErrorCode } from '../common/errors';
import { UpdateEventDto } from './dto/event.dto';
import { CreateGuestDto, UpdateGuestDto } from './dto/guest.dto';

export const EVENT_INCLUDE = {
  invitation: { select: { id: true, slug: true, status: true, viewCount: true, publishedAt: true, template: { select: { id: true, name: true, style: true, theme: true } } } },
  request: { select: { id: true } },
  _count: { select: { guests: true } },
} satisfies Prisma.EventInclude;

export type EventWithInvitation = Prisma.EventGetPayload<{ include: typeof EVENT_INCLUDE }>;

export function presentEvent(e: EventWithInvitation) {
  const { _count, request, ...event } = e;
  return { ...event, guestCount: _count.guests, requestId: request?.id ?? null };
}

export type GuestInvitationStatus = 'NOT_SENT' | 'SENT' | 'VIEWED' | 'RESPONDED';
export const guestInvitationStatus = (g: Pick<Guest, 'respondedAt' | 'invitationOpenedAt' | 'sentAt'>): GuestInvitationStatus =>
  g.respondedAt ? 'RESPONDED' : g.invitationOpenedAt ? 'VIEWED' : g.sentAt ? 'SENT' : 'NOT_SENT';

/**
 * Customer events, guests and RSVP statistics.
 * Every method receives an event that EventOwnerGuard already verified belongs to the caller.
 */
@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly uploads: UploadsService,
    private readonly links: InviteLinkService,
  ) {}

  // ------------------------------------------------------------------ events

  async listForOwner(ownerId: string) {
    const events = await this.prisma.event.findMany({
      where: { ownerId },
      orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
      include: EVENT_INCLUDE,
    });
    return events.map(presentEvent);
  }

  async get(event: Pick<Event, 'id'>) {
    const e = await this.prisma.event.findUniqueOrThrow({ where: { id: event.id }, include: EVENT_INCLUDE });
    return { ...presentEvent(e), stats: (await this.rsvpStats(e)) };
  }

  async update(event: Event, dto: UpdateEventDto) {
    assertDates({ eventDate: dto.eventDate !== undefined ? dto.eventDate : event.eventDate, endDate: dto.endDate !== undefined ? dto.endDate : event.endDate, rsvpDeadline: dto.rsvpDeadline !== undefined ? dto.rsvpDeadline : event.rsvpDeadline });
    await this.prisma.event.update({ where: { id: event.id }, data: dto });
    return this.get(event);
  }

  /** Deletes the event with its invitation website, guests, responses and photos. */
  async remove(event: Event) {
    const media = await this.prisma.media.findMany({ where: { eventId: event.id }, select: { storageKey: true, driver: true } });
    await this.prisma.event.delete({ where: { id: event.id } });
    await Promise.all(media.map((m) => this.uploads.removeStored(m.storageKey, m.driver)));
    await this.uploads.remove(event.coverImageUrl);
  }

  // ------------------------------------------------------------------ guests

  private async slugOf(eventId: string) {
    return (await this.prisma.invitation.findUnique({ where: { eventId }, select: { slug: true } }))?.slug ?? null;
  }

  async listGuests(event: Event) {
    const [guests, slug] = await Promise.all([this.prisma.guest.findMany({ where: { eventId: event.id }, orderBy: { createdAt: 'asc' } }), this.slugOf(event.id)]);
    return guests.map((g) => this.presentGuest(g, slug));
  }

  async addGuests(event: Event, dtos: CreateGuestDto[]) {
    const { maxGuestsPerEvent } = await this.settings.get();
    const current = await this.prisma.guest.count({ where: { eventId: event.id } });
    if (current + dtos.length > maxGuestsPerEvent) {
      throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, `An event can have up to ${maxGuestsPerEvent} guests (currently ${current}).`));
    }
    const created = await this.prisma.$transaction(dtos.map((d) => this.prisma.guest.create({ data: { ...d, eventId: event.id, source: RsvpSource.HOST } })));
    const slug = await this.slugOf(event.id);
    return created.map((g) => this.presentGuest(g, slug));
  }

  async updateGuest(event: Event, guestId: string, dto: UpdateGuestDto) {
    const guest = await this.guestOrThrow(event, guestId);
    const partySize = dto.partySize ?? guest.partySize;
    const status = dto.rsvpStatus ?? guest.rsvpStatus;
    let attendingCount = dto.attendingCount !== undefined ? dto.attendingCount : guest.attendingCount;
    if (status === RsvpStatus.ACCEPTED) attendingCount = Math.min(Math.max(attendingCount ?? 1, 1), partySize);
    else attendingCount = null;
    const statusChanged = dto.rsvpStatus !== undefined && dto.rsvpStatus !== guest.rsvpStatus;

    const [updated] = await this.prisma.$transaction([
      this.prisma.guest.update({
        where: { id: guest.id },
        data: { ...dto, attendingCount, ...(statusChanged ? { respondedAt: status === RsvpStatus.PENDING ? null : new Date() } : {}) },
      }),
      // Replies recorded by the host are part of the RSVP history too.
      ...(statusChanged && status !== RsvpStatus.PENDING
        ? [this.prisma.rsvpResponse.create({ data: { eventId: event.id, guestId: guest.id, status, attendingCount, dietary: dto.dietary ?? guest.dietary, source: RsvpSource.HOST } })]
        : []),
    ]);
    return this.presentGuest(updated, await this.slugOf(event.id));
  }

  async removeGuest(event: Event, guestId: string) {
    const guest = await this.guestOrThrow(event, guestId);
    await this.prisma.guest.delete({ where: { id: guest.id } });
  }

  async resetGuestLink(event: Event, guestId: string) {
    const guest = await this.guestOrThrow(event, guestId);
    const updated = await this.prisma.guest.update({ where: { id: guest.id }, data: { inviteVersion: { increment: 1 }, invitationOpenedAt: null } });
    return this.presentGuest(updated, await this.slugOf(event.id));
  }

  /** Scoped to this event: ids belonging to other events are silently ignored. */
  async markSent(event: Event, guestIds: string[], sent: boolean) {
    const res = await this.prisma.guest.updateMany({ where: { eventId: event.id, id: { in: guestIds } }, data: { sentAt: sent ? new Date() : null } });
    return { updated: res.count };
  }

  async responses(event: Event) {
    return this.prisma.rsvpResponse.findMany({
      where: { eventId: event.id },
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { guest: { select: { id: true, name: true, groupName: true } } },
    });
  }

  // ------------------------------------------------------------------- stats

  async rsvpStats(event: Pick<Event, 'id'>) {
    const guests = await this.prisma.guest.findMany({ where: { eventId: event.id }, select: SUMMARY_SELECT });
    return { eventId: event.id, ...summarise(guests) };
  }

  /** Customer analytics across all their events (or one owned event). */
  async analyticsForOwner(ownerId: string, eventId?: string) {
    const where: Prisma.EventWhereInput = { ownerId, ...(eventId ? { id: eventId } : {}) };
    const events = await this.prisma.event.findMany({
      where,
      orderBy: [{ eventDate: { sort: 'asc', nulls: 'last' } }],
      select: { id: true, title: true, eventDate: true, status: true, invitation: { select: { status: true, viewCount: true, slug: true } }, guests: { select: { ...SUMMARY_SELECT, groupName: true } } },
    });
    if (eventId && events.length === 0) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Event not found.'));

    const perEvent = events.map(({ guests, invitation, ...e }) => ({ ...e, invitationStatus: invitation?.status ?? null, views: invitation?.viewCount ?? 0, ...summarise(guests) }));
    const all = events.flatMap((e) => e.guests);

    const groups = new Map<string, GuestSummaryRow[]>();
    for (const g of all) {
      const key = g.groupName?.trim() || 'No group';
      groups.set(key, [...(groups.get(key) ?? []), g]);
    }

    const since = new Date(Date.now() - 29 * 864e5);
    since.setHours(0, 0, 0, 0);
    const responses = await this.prisma.rsvpResponse.findMany({
      where: { event: where, createdAt: { gte: since } },
      select: { status: true, createdAt: true },
    });
    const trend = Array.from({ length: 30 }, (_, i) => {
      const d = new Date(since.getTime() + i * 864e5);
      return { date: d.toISOString().slice(0, 10), ACCEPTED: 0, DECLINED: 0, MAYBE: 0 };
    });
    for (const r of responses) {
      const idx = Math.floor((r.createdAt.getTime() - since.getTime()) / 864e5);
      if (idx >= 0 && idx < 30 && r.status !== RsvpStatus.PENDING) trend[idx][r.status as 'ACCEPTED' | 'DECLINED' | 'MAYBE']++;
    }

    return {
      totals: { events: events.length, views: perEvent.reduce((a, e) => a + e.views, 0), ...summarise(all) },
      events: perEvent,
      groups: [...groups.entries()].map(([group, rows]) => ({ group, ...summarise(rows) })).sort((a, b) => b.totalGuests - a.totalGuests),
      trend,
    };
  }

  // ----------------------------------------------------------------- helpers

  private async guestOrThrow(event: Event, guestId: string): Promise<Guest> {
    const guest = isUUID(guestId) ? await this.prisma.guest.findFirst({ where: { id: guestId, eventId: event.id } }) : null;
    if (!guest) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Guest not found.'));
    return guest;
  }

  presentGuest(g: Guest, slug: string | null) {
    const { inviteVersion: _v, ...rest } = g;
    return { ...rest, invitationStatus: guestInvitationStatus(g), inviteUrl: slug ? this.links.inviteUrl(slug, g) : null };
  }
}

export function assertDates(d: { eventDate?: Date | null; endDate?: Date | null; rsvpDeadline?: Date | null }) {
  const errors: Record<string, string[]> = {};
  if (d.eventDate && d.rsvpDeadline && d.rsvpDeadline > d.eventDate) errors.rsvpDeadline = ['Must be before the event date'];
  if (d.eventDate && d.endDate && d.endDate < d.eventDate) errors.endDate = ['Must be after the start time'];
  if (Object.keys(errors).length) {
    throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: errors.rsvpDeadline ? 'The RSVP deadline must be before the event.' : 'The end time must be after the start time.', errors });
  }
}

const SUMMARY_SELECT = { rsvpStatus: true, partySize: true, attendingCount: true, invitationOpenedAt: true, sentAt: true, respondedAt: true } satisfies Prisma.GuestSelect;
type GuestSummaryRow = { rsvpStatus: RsvpStatus; partySize: number; attendingCount: number | null; invitationOpenedAt: Date | null; sentAt?: Date | null; respondedAt?: Date | null };

export function summarise(guests: GuestSummaryRow[]) {
  const byStatus = { PENDING: 0, ACCEPTED: 0, DECLINED: 0, MAYBE: 0 } as Record<RsvpStatus, number>;
  let expectedAttendees = 0;
  let invitedPeople = 0;
  let opened = 0;
  let sent = 0;
  for (const g of guests) {
    byStatus[g.rsvpStatus]++;
    invitedPeople += g.partySize;
    if (g.rsvpStatus === RsvpStatus.ACCEPTED) expectedAttendees += g.attendingCount ?? 1;
    if (g.invitationOpenedAt) opened++;
    if (g.sentAt || g.invitationOpenedAt || g.respondedAt) sent++;
  }
  const totalGuests = guests.length;
  const responded = totalGuests - byStatus.PENDING;
  return { totalGuests, invitedPeople, invited: sent, expectedAttendees, opened, responded, responseRate: totalGuests ? Math.round((responded / totalGuests) * 100) : 0, byStatus };
}
