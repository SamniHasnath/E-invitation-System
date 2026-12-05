import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Guest, InvitationStatus, Prisma, RsvpSource, RsvpStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InviteLinkService } from '../guests/invite-link.service';
import { SettingsService } from '../settings/settings.service';
import { InvitationsService } from '../invitations/invitations.service';
import { apiError, ErrorCode } from '../common/errors';
import { resolveInvitationSettings } from '../site/site-validation';
import { rsvpWindow } from '../site/site-render';
import { RsvpDto } from './rsvp.dto';

const guestView = (g: Guest) => ({
  name: g.name, phone: g.phone, partySize: g.partySize, rsvpStatus: g.rsvpStatus, attendingCount: g.attendingCount,
  dietary: g.dietary, rsvpMessage: g.rsvpMessage, respondedAt: g.respondedAt, tableNumber: g.tableNumber,
  companyName: g.companyName, jobTitle: g.jobTitle,
});

/**
 * Public guest website + RSVP. No account.
 *  - /invite/<slug> shows a PUBLISHED invitation only.
 *  - A personal ?g=<token> identifies one guest of THAT event (HMAC-signed, revocable).
 *  - Without a token, guests may reply only if the host enabled open RSVP; the email
 *    then identifies the reply and duplicates are rejected (they get a personal token
 *    back to change their answer later).
 * Nothing about the host account, other guests or other events is ever returned.
 */
@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly links: InviteLinkService,
    private readonly settings: SettingsService,
    private readonly invitations: InvitationsService,
  ) {}

  async getInvitation(slug: string, token?: string) {
    const inv = await this.publishedOrThrow(slug);
    const guest = token ? await this.guestForToken(token, inv.eventId) : null;
    await this.prisma.$transaction([
      this.prisma.invitation.update({ where: { id: inv.id }, data: { viewCount: { increment: 1 } } }),
      ...(guest && !guest.invitationOpenedAt ? [this.prisma.guest.update({ where: { id: guest.id }, data: { invitationOpenedAt: new Date() } })] : []),
    ]);
    return { ...this.invitations.payload(inv, 'live', guest ? guestView(guest) : null, guest ? token : null), guestLinkInvalid: !!token && !guest };
  }

  async rsvp(slug: string, dto: RsvpDto) {
    const inv = await this.publishedOrThrow(slug);
    const window = rsvpWindow(inv.event);
    if (!window.open) throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, window.reason!));
    const s = resolveInvitationSettings(inv.template.settings, inv.settings);
    const status = dto.status as RsvpStatus;

    let guest: Guest;
    let token: string;
    let source: RsvpSource;

    if (dto.guestToken) {
      const found = await this.guestForToken(dto.guestToken, inv.eventId);
      if (!found) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'This personal invitation link is no longer valid. Please ask your host for a new one.'));
      if (found.respondedAt && !s.allowUpdates) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'You have already replied. Please contact your host to change your answer.'));
      guest = found;
      token = dto.guestToken;
      source = RsvpSource.GUEST_LINK;
    } else {
      if (!s.allowOpenRsvp) throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, 'Replies for this event are accepted through personal invitation links only.'));
      const errors: Record<string, string[]> = {};
      if (!dto.name) errors.name = ['Please enter your name'];
      if (!dto.email) errors.email = ['Please enter your email so the host can identify your reply'];
      if (Object.keys(errors).length) throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: 'Please check the highlighted fields.', errors });

      // Duplicate handling: one reply per email per event. Changing it requires the personal token.
      const existing = await this.prisma.guest.findFirst({ where: { eventId: inv.eventId, email: dto.email! } });
      if (existing) {
        throw new ConflictException(apiError(ErrorCode.CONFLICT, 'A reply with this email already exists for this event. Use your personal invitation link (or the device you replied from) to change it.'));
      }
      const { maxGuestsPerEvent } = await this.settings.get();
      if ((await this.prisma.guest.count({ where: { eventId: inv.eventId } })) >= maxGuestsPerEvent) {
        throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, 'This event is no longer accepting new replies. Please contact your host.'));
      }
      guest = await this.prisma.guest.create({
        data: {
          eventId: inv.eventId, name: dto.name!, email: dto.email!, phone: dto.phone ?? null, companyName: dto.companyName ?? null, jobTitle: dto.jobTitle ?? null, groupName: 'Open RSVP',
          partySize: s.collectAttendingCount ? Math.min(Math.max(dto.attendingCount ?? 1, 1), s.maxPartySize) : 1,
          source: RsvpSource.OPEN_RSVP, invitationOpenedAt: new Date(),
        },
      });
      token = this.links.token(guest.id, guest.inviteVersion);
      source = RsvpSource.OPEN_RSVP;
    }

    let attendingCount: number | null = null;
    if (status === RsvpStatus.ACCEPTED) {
      if (s.collectAttendingCount) {
        if (!dto.attendingCount) throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: 'Tell us how many people are coming.', errors: { attendingCount: ['Required'] } });
        if (dto.attendingCount > guest.partySize) {
          throw new BadRequestException({
            code: ErrorCode.VALIDATION_FAILED,
            message: `This invitation is for up to ${guest.partySize} ${guest.partySize === 1 ? 'person' : 'people'}.`,
            errors: { attendingCount: [`Maximum ${guest.partySize}`] },
          });
        }
        attendingCount = dto.attendingCount;
      } else attendingCount = 1;
    }
    const dietary = s.collectDietary ? (dto.dietary ?? null) : null;
    const message = s.collectMessage ? (dto.message ?? null) : null;

    const now = new Date();
    const [updated] = await this.prisma.$transaction([
      this.prisma.guest.update({
        where: { id: guest.id },
        data: { rsvpStatus: status, attendingCount, dietary, rsvpMessage: message, phone: dto.phone !== undefined ? dto.phone : guest.phone, companyName: dto.companyName !== undefined ? dto.companyName : guest.companyName, jobTitle: dto.jobTitle !== undefined ? dto.jobTitle : guest.jobTitle, respondedAt: now, invitationOpenedAt: guest.invitationOpenedAt ?? now },
      }),
      this.prisma.rsvpResponse.create({ data: { eventId: inv.eventId, guestId: guest.id, status, attendingCount, dietary, message, source } }),
    ] as [Prisma.Prisma__GuestClient<Guest>, Prisma.PrismaPromise<unknown>]);

    return { ...this.invitations.payload(inv, 'live', guestView(updated), token), guestLinkInvalid: false };
  }

  /** Legacy /i/<token> links → the invitation's slug (frontend redirects to /invite/<slug>?g=<token>). */
  async resolveGuestLink(token: string) {
    const parsed = this.links.parse(token);
    const notFound = new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'This invitation link is not valid. Please check with your host.'));
    if (!parsed) throw notFound;
    const guest = await this.prisma.guest.findUnique({ where: { id: parsed.guestId }, include: { event: { include: { invitation: { select: { slug: true, status: true } } } } } });
    if (!guest || !this.links.verify(guest.id, guest.inviteVersion, parsed.signature)) throw notFound;
    if (guest.event.invitation?.status !== InvitationStatus.PUBLISHED) throw notFound;
    return { slug: guest.event.invitation.slug };
  }

  async publicSettings() {
    const s = await this.settings.get();
    return { siteName: s.siteName, supportEmail: s.supportEmail, allowRegistration: s.allowRegistration };
  }

  // ---------------------------------------------------------------- helpers

  private async publishedOrThrow(slug: string) {
    const notFound = new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'This invitation could not be found. Please check the link with your host.'));
    if (!/^[a-z0-9-]{1,80}$/.test(slug ?? '')) throw notFound;
    const inv = await this.invitations.findBySlug(slug);
    // Same 404 for unknown slugs and drafts / unpublished sites (no probing).
    if (!inv || inv.status !== InvitationStatus.PUBLISHED) throw notFound;
    return inv;
  }

  /** The guest only if the token is valid AND belongs to this invitation's event. */
  private async guestForToken(token: string, eventId: string) {
    const parsed = this.links.parse(token);
    if (!parsed) return null;
    const guest = await this.prisma.guest.findFirst({ where: { id: parsed.guestId, eventId } });
    if (!guest || !this.links.verify(guest.id, guest.inviteVersion, parsed.signature)) return null;
    return guest;
  }
}
