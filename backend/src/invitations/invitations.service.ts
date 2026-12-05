import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { EventStatus, InvitationStatus, Prisma, RequestStatus, TemplateStatus } from '@prisma/client';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { MediaService } from '../media/media.service';
import { InviteLinkService } from '../guests/invite-link.service';
import { SettingsService } from '../settings/settings.service';
import { AuthUser } from '../common/types/auth-user';
import { apiError, ErrorCode } from '../common/errors';
import { slugify } from '../common/utils/slug';
import { assertDates } from '../events/events.service';
import { CORE_FIELDS, isCoreKey, RESERVED_SLUGS, SLUG_PATTERN } from '../site/site.constants';
import {
  FieldDef, missingRequired, normaliseTemplateSettings, resolveInvitationSettings, validateCustomerTheme, validateFieldValue, validationError,
} from '../site/site-validation';
import { buildSitePayload, resolveInvitationValues, resolveSampleValues, rsvpWindow, TEMPLATE_STRUCTURE_INCLUDE } from '../site/site-render';
import { DemoPaymentDto, UpdateInvitationDto } from './dto';

const INVITATION_INCLUDE = {
  event: true,
  template: { include: TEMPLATE_STRUCTURE_INCLUDE },
} satisfies Prisma.InvitationInclude;
type FullInvitation = Prisma.InvitationGetPayload<{ include: typeof INVITATION_INCLUDE }>;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** Request details that pre-fill template fields when the invitation is created. */
const PREFILL_KEYS = ['brideName', 'groomName', 'partnerOne', 'partnerTwo', 'celebrantName', 'companyName', 'age', 'years'] as const;

/**
 * Customer invitation website instances.
 * The original Template is only ever READ here. Everything the customer changes is
 * stored on their own Event / Invitation rows, so two customers using the same template
 * never affect each other (or the template).
 */
@Injectable()
export class InvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly media: MediaService,
    private readonly links: InviteLinkService,
    private readonly settingsService: SettingsService,
  ) {}

  // ------------------------------------------------------------------ create

  /**
   * "Customize design": creates the customer's own event + invitation copy of a published
   * template, pre-filled with the template's sample content so the editor starts from the
   * design the customer just previewed. No admin approval is involved.
   */
  async createFromTemplate(user: AuthUser, templateId: string) {
    const t = isUUID(templateId)
      ? await this.prisma.template.findFirst({ where: { id: templateId, status: TemplateStatus.PUBLISHED, OR: [{ categoryId: null }, { category: { isActive: true } }] }, include: TEMPLATE_STRUCTURE_INCLUDE })
      : null;
    if (!t) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'This template is not available.'));
    const { maxEventsPerCustomer } = await this.settingsService.get();
    if ((await this.prisma.event.count({ where: { ownerId: user.id } })) >= maxEventsPerCustomer) {
      throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, `You can have up to ${maxEventsPerCustomer} invitation websites. Delete an old event to start a new one.`));
    }

    const sample = resolveSampleValues(t);
    const editable = new Map(t.fields.filter((f) => f.isEditable && f.isVisible).map((f) => [f.key, f]));
    const content: Obj = {};
    const eventData: Obj = {};
    for (const [key, value] of Object.entries(sample)) {
      if (value === null || value === undefined || value === '') continue;
      if (isCoreKey(key)) {
        const def = CORE_FIELDS[key];
        if (def.type === 'DATETIME') {
          const d = new Date(value as string);
          if (!Number.isNaN(d.getTime())) eventData[def.column] = d;
        } else if (typeof value === 'string') eventData[def.column] = value;
      } else if (editable.has(key)) content[key] = value;
    }
    const hostNames = (eventData.hostNames as string | undefined) ?? null;
    const title = ((eventData.title as string | undefined) || hostNames || `My ${t.category?.name ?? ''} invitation`.replace(/\s+/g, ' ')).slice(0, 150);
    delete eventData.title;
    const slug = await this.uniqueSlug(slugify(hostNames || title).slice(0, 50));

    const invitationId = await this.prisma.$transaction(async (tx) => {
      const event = await tx.event.create({
        data: { ...(eventData as Prisma.EventUncheckedCreateInput), ownerId: user.id, title, eventType: t.category?.slug ?? null },
      });
      const inv = await tx.invitation.create({
        data: { eventId: event.id, templateId: t.id, slug, status: InvitationStatus.DRAFT, content: content as Prisma.InputJsonValue },
      });
      return inv.id;
    });
    return this.getMine(invitationId, user.id);
  }

  /** Creates the event + invitation from an APPROVED request owned by the caller. Idempotent per request. */
  async createFromRequest(user: AuthUser, requestId: string) {
    const req = isUUID(requestId)
      ? await this.prisma.templateRequest.findFirst({
          where: { id: requestId, customerId: user.id },
          include: { template: { include: { category: true, fields: true } }, event: { include: { invitation: true } } },
        })
      : null;
    if (!req) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Request not found.'));
    if (req.status !== RequestStatus.APPROVED) {
      throw new ConflictException(apiError(ErrorCode.FORBIDDEN, 'This request has not been approved yet. You can create your invitation once our team approves it.'));
    }
    if (req.event?.invitation) return this.getMine(req.event.invitation.id, user.id);

    const details = isObj(req.details) ? (req.details as Record<string, string>) : {};
    const hostNames =
      details.hostNames ||
      [details.brideName, details.groomName].filter(Boolean).join(' & ') ||
      [details.partnerOne, details.partnerTwo].filter(Boolean).join(' & ') ||
      details.celebrantName || details.companyName || null;

    const fieldTypes = new Map(req.template.fields.map((f) => [f.key, f.type]));
    const content: Obj = {};
    for (const k of PREFILL_KEYS) {
      if (!details[k] || !fieldTypes.has(k)) continue;
      content[k] = fieldTypes.get(k) === 'NUMBER' ? Number(details[k]) || null : details[k];
    }
    if (req.contactName && fieldTypes.has('contactName')) content.contactName = req.contactName;
    if (req.contactEmail && fieldTypes.has('contactEmail')) content.contactEmail = req.contactEmail;
    if (req.contactPhone && fieldTypes.has('contactPhone')) content.contactPhone = req.contactPhone;
    for (const k of Object.keys(content)) if (content[k] === null) delete content[k];

    const slug = await this.uniqueSlug(slugify(hostNames || req.eventTitle).slice(0, 50));

    const invitationId = await this.prisma.$transaction(async (tx) => {
      // Claim the request first: concurrent clicks cannot create two events.
      const eventId =
        req.eventId ??
        (
          await tx.event.create({
            data: {
              ownerId: user.id, title: req.eventTitle, eventType: req.template.category?.slug ?? null, hostNames,
              message: req.message, eventDate: req.eventDate, venue: req.venue, venueAddress: req.venueAddress,
            },
          })
        ).id;
      if (!req.eventId) {
        const claimed = await tx.templateRequest.updateMany({ where: { id: req.id, eventId: null, status: RequestStatus.APPROVED }, data: { eventId } });
        if (claimed.count !== 1) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'An invitation is already being created for this request. Please refresh.'));
      }
      const inv = await tx.invitation.create({
        data: { eventId, templateId: req.templateId, slug, status: InvitationStatus.DRAFT, content: content as Prisma.InputJsonValue },
      });
      return inv.id;
    });
    return this.getMine(invitationId, user.id);
  }

  // -------------------------------------------------------------------- read

  async listMine(ownerId: string) {
    const items = await this.prisma.invitation.findMany({
      where: { event: { ownerId } },
      orderBy: { updatedAt: 'desc' },
      include: {
        event: { select: { id: true, title: true, eventDate: true, venue: true, status: true, _count: { select: { guests: true } } } },
        template: { select: { id: true, name: true, style: true, theme: true, price: true, category: { select: { name: true, slug: true } } } },
      },
    });
    const responded = await this.prisma.guest.groupBy({
      by: ['eventId'], where: { eventId: { in: items.map((i) => i.eventId) }, rsvpStatus: { not: 'PENDING' } }, _count: { _all: true },
    });
    const respondedBy = new Map(responded.map((r) => [r.eventId, r._count._all]));
    const { priceOf } = await this.settingsService.pricing();
    return items.map((i) => ({
      id: i.id, slug: i.slug, status: i.status, publishedAt: i.publishedAt, viewCount: i.viewCount, updatedAt: i.updatedAt, theme: i.theme,
      url: this.links.inviteUrl(i.slug), event: i.event, template: i.template, responses: respondedBy.get(i.eventId) ?? 0,
      paid: i.paidAt !== null || priceOf(i.template.price) === 0, price: priceOf(i.template.price),
    }));
  }

  /** Everything the editor needs: editable field definitions, current values, permissions. */
  async getMine(id: string, ownerId: string) {
    const inv = await this.ownedOrThrow(id, ownerId);
    const t = inv.template;
    const settings = normaliseTemplateSettings(t.settings);
    const { currency, priceOf } = await this.settingsService.pricing();
    const receipt = await this.prisma.payment.findFirst({
      where: { invitationId: inv.id, status: 'SUCCEEDED' }, orderBy: { createdAt: 'desc' },
      select: { reference: true, amount: true, currency: true, cardLast4: true, method: true, createdAt: true },
    });
    return {
      payment: { price: priceOf(t.price), currency, paid: inv.paidAt !== null || priceOf(t.price) === 0, paidAt: inv.paidAt, receipt },
      id: inv.id, slug: inv.slug, status: inv.status, publishedAt: inv.publishedAt, viewCount: inv.viewCount, updatedAt: inv.updatedAt,
      url: this.links.inviteUrl(inv.slug),
      theme: inv.theme, sectionOverrides: inv.sectionOverrides,
      settings: resolveInvitationSettings(t.settings, inv.settings),
      event: { id: inv.event.id, title: inv.event.title, status: inv.event.status },
      values: resolveInvitationValues(t.fields, inv.content, inv.event),
      template: {
        id: t.id, name: t.name, style: t.style, theme: t.theme, category: t.category, customization: settings.customer,
        sections: t.sections.filter((s) => s.isEnabled).map((s) => ({ id: s.id, type: s.type, title: s.title, customerCanHide: s.customerCanHide && settings.customer.sections })),
        fields: t.fields
          .filter((f) => f.isVisible && f.isEditable)
          .map(({ key, label, type, groupName, helpText, placeholder, isRequired, defaultValue, validation, options }) => ({ key, label, type, groupName, helpText, placeholder, isRequired, defaultValue, validation, options })),
      },
      missingRequired: missingRequired(t.fields as FieldDef[], resolveInvitationValues(t.fields, inv.content, inv.event)).map((f) => ({ key: f.key, label: f.label })),
    };
  }

  async preview(id: string, ownerId: string) {
    const inv = await this.ownedOrThrow(id, ownerId);
    return this.payload(inv, 'preview');
  }

  // ------------------------------------------------------------------ update

  async update(id: string, user: AuthUser, dto: UpdateInvitationDto) {
    const inv = await this.ownedOrThrow(id, user.id);
    const t = inv.template;
    const tSettings = normaliseTemplateSettings(t.settings);
    const eventData: Prisma.EventUpdateInput = {};
    let content: Obj | undefined;

    if (dto.values) {
      const fields = new Map(t.fields.map((f) => [f.key, f as FieldDef]));
      const allowed = await this.media.allowedImageUrls(inv.eventId, t.id);
      content = { ...(isObj(inv.content) ? inv.content : {}) };
      for (const [key, raw] of Object.entries(dto.values)) {
        const field = fields.get(key);
        if (!field || !field.isEditable || !field.isVisible) throw validationError({ [key]: 'This field cannot be edited on this template' });
        const value = validateFieldValue(field, raw, { isAllowedImage: (u) => allowed.has(u) });
        if (isCoreKey(key)) {
          const column = CORE_FIELDS[key].column;
          if (column === 'title' && value === null) throw validationError({ title: 'Event title is required' });
          (eventData as Obj)[column] = CORE_FIELDS[key].type === 'DATETIME' && value !== null ? new Date(value as string) : value;
        } else if (value === null) delete content[key];
        else content[key] = value;
      }
      const merged = { ...inv.event, ...(eventData as Obj) } as { eventDate: Date | null; endDate: Date | null; rsvpDeadline: Date | null };
      assertDates({ eventDate: merged.eventDate, endDate: merged.endDate, rsvpDeadline: merged.rsvpDeadline });
    }

    const theme = dto.theme !== undefined ? validateCustomerTheme(dto.theme, tSettings.customer) : undefined;

    let sectionOverrides: Obj | undefined;
    if (dto.sectionOverrides) {
      const hideable = new Set(t.sections.filter((s) => s.customerCanHide && tSettings.customer.sections).map((s) => s.id));
      sectionOverrides = {};
      for (const [sid, v] of Object.entries(dto.sectionOverrides)) {
        if (!hideable.has(sid)) throw validationError({ [`sections.${sid}`]: 'This section cannot be hidden on this template' });
        if (!isObj(v) || typeof v.hidden !== 'boolean' || Object.keys(v).length !== 1) throw validationError({ [`sections.${sid}`]: 'Expected { hidden: true | false }' });
        if (v.hidden) sectionOverrides[sid] = { hidden: true };
      }
    }

    let settings: Obj | undefined;
    if (dto.settings) {
      settings = {};
      const errors: Record<string, string> = {};
      for (const [k, v] of Object.entries(dto.settings)) {
        if (['allowOpenRsvp', 'collectAttendingCount', 'collectDietary', 'collectMessage', 'allowUpdates'].includes(k)) {
          if (typeof v !== 'boolean') errors[`settings.${k}`] = 'Must be on or off';
          else settings[k] = v;
        } else if (k === 'maxPartySize') {
          if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > 20) errors[`settings.${k}`] = 'Must be between 1 and 20';
          else settings[k] = v;
        } else errors[`settings.${k}`] = 'Unknown setting';
      }
      if (Object.keys(errors).length) throw validationError(errors);
    }

    if (dto.slug && dto.slug !== inv.slug) await this.assertSlugAvailable(dto.slug, inv.id);

    try {
      await this.prisma.$transaction([
        ...(Object.keys(eventData).length ? [this.prisma.event.update({ where: { id: inv.eventId }, data: eventData })] : []),
        this.prisma.invitation.update({
          where: { id: inv.id },
          data: {
            ...(content ? { content: content as Prisma.InputJsonValue } : {}),
            ...(theme !== undefined ? { theme: theme as Prisma.InputJsonValue } : {}),
            ...(sectionOverrides ? { sectionOverrides: sectionOverrides as Prisma.InputJsonValue } : {}),
            ...(settings ? { settings: { ...(isObj(inv.settings) ? inv.settings : {}), ...settings } as Prisma.InputJsonValue } : {}),
            ...(dto.slug ? { slug: dto.slug } : {}),
          },
        }),
      ]);
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new ConflictException({ code: ErrorCode.CONFLICT, message: 'That web address is already taken.', errors: { slug: ['Already taken'] } });
      }
      throw e;
    }
    return this.getMine(id, user.id);
  }

  async checkSlug(slug: string, ownerId: string, invitationId?: string) {
    if (invitationId) await this.ownedOrThrow(invitationId, ownerId);
    try {
      await this.assertSlugAvailable(slug, invitationId);
      return { slug, available: true };
    } catch (e) {
      const res = (e as { getResponse?: () => { message?: string } }).getResponse?.();
      return { slug, available: false, reason: res?.message ?? 'Not available' };
    }
  }

  // --------------------------------------------------------------- publishing

  /** Customers edit for free; a website can go live only once its template price is paid. */
  private async isPaid(inv: { paidAt: Date | null; template: { price: number } }) {
    if (inv.paidAt !== null) return true;
    const { priceOf } = await this.settingsService.pricing();
    return priceOf(inv.template.price) === 0;
  }

  /** Everything that must be true before a website can go live (checked BEFORE taking payment). */
  private assertPublishable(inv: FullInvitation) {
    if (inv.event.status === EventStatus.CANCELLED) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This event is cancelled. Re-activate it before publishing.'));
    const missing = missingRequired(inv.template.fields as FieldDef[], resolveInvitationValues(inv.template.fields, inv.content, inv.event));
    if (missing.length) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_FAILED,
        message: `Please fill in: ${missing.map((m) => m.label).join(', ')}.`,
        errors: Object.fromEntries(missing.map((m) => [m.key, ['Required before publishing']])),
      });
    }
  }

  async publish(id: string, ownerId: string) {
    const inv = await this.ownedOrThrow(id, ownerId);
    this.assertPublishable(inv);
    if (!(await this.isPaid(inv))) {
      throw new HttpException(apiError(ErrorCode.PAYMENT_REQUIRED, 'Please complete payment to publish your website.'), HttpStatus.PAYMENT_REQUIRED);
    }
    await this.prisma.invitation.update({ where: { id }, data: { status: InvitationStatus.PUBLISHED, publishedAt: inv.publishedAt ?? new Date() } });
    return this.getMine(id, ownerId);
  }

  /**
   * DEMO checkout: validates the card details locally, records a payment for the
   * template price and publishes. No gateway is called and no money moves.
   * Card 4000 0000 0000 0002 is always declined, to demo the failure path.
   */
  async payAndPublish(id: string, ownerId: string, dto: DemoPaymentDto) {
    const inv = await this.ownedOrThrow(id, ownerId);
    if (await this.isPaid(inv)) return this.publish(id, ownerId);
    this.assertPublishable(inv);

    const digits = dto.cardNumber.replace(/\s+/g, '');
    if (!luhnValid(digits)) throw validationError({ cardNumber: 'This card number is not valid' });
    const [mm, yy] = dto.expiry.split('/').map(Number);
    const now = new Date();
    if (2000 + yy < now.getFullYear() || (2000 + yy === now.getFullYear() && mm < now.getMonth() + 1)) throw validationError({ expiry: 'This card has expired' });
    if (digits === '4000000000000002') {
      throw new HttpException(apiError(ErrorCode.PAYMENT_DECLINED, 'Your card was declined. Please try another card.'), HttpStatus.PAYMENT_REQUIRED);
    }

    const { currency } = await this.settingsService.get();
    const reference = `IA-${now.toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(4).toString('hex').toUpperCase()}`;
    await this.prisma.$transaction(async (tx) => {
      // Claim first: two quick clicks cannot charge twice.
      const claimed = await tx.invitation.updateMany({
        where: { id, paidAt: null },
        data: { paidAt: now, status: InvitationStatus.PUBLISHED, publishedAt: inv.publishedAt ?? now },
      });
      if (claimed.count !== 1) return;
      await tx.payment.create({
        data: {
          invitationId: id, customerId: ownerId, templateId: inv.templateId, amount: inv.template.price, currency,
          reference, cardLast4: digits.slice(-4), method: 'DEMO_CARD', status: 'SUCCEEDED',
        },
      });
    });
    return this.getMine(id, ownerId);
  }

  async unpublish(id: string, ownerId: string) {
    const inv = await this.ownedOrThrow(id, ownerId);
    if (inv.status === InvitationStatus.PUBLISHED) await this.prisma.invitation.update({ where: { id }, data: { status: InvitationStatus.UNPUBLISHED } });
    return this.getMine(id, ownerId);
  }

  // ------------------------------------------------------------------ shared

  /** Builds the public render payload for an invitation (shared with PublicService). */
  payload(inv: FullInvitation, mode: 'preview' | 'live', guest?: Parameters<typeof buildSitePayload>[0]['guest'], guestToken?: string | null) {
    return buildSitePayload({
      template: inv.template,
      mode,
      slug: inv.slug,
      values: resolveInvitationValues(inv.template.fields, inv.content, inv.event),
      themeOverride: inv.theme,
      sectionOverrides: normaliseTemplateSettings(inv.template.settings).customer.sections ? inv.sectionOverrides : {},
      settings: resolveInvitationSettings(inv.template.settings, inv.settings),
      rsvpWindow: rsvpWindow(inv.event),
      guest,
      guestToken,
    });
  }

  findBySlug(slug: string) {
    return this.prisma.invitation.findUnique({ where: { slug }, include: INVITATION_INCLUDE });
  }

  private async ownedOrThrow(id: string, ownerId: string): Promise<FullInvitation> {
    const inv = isUUID(id) ? await this.prisma.invitation.findFirst({ where: { id, event: { ownerId } }, include: INVITATION_INCLUDE }) : null;
    if (!inv) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Invitation not found.'));
    return inv;
  }

  private async assertSlugAvailable(slug: string, exceptId?: string) {
    const bad = (msg: string) => new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: msg, errors: { slug: [msg] } });
    if (slug.length < 3 || slug.length > 60 || !SLUG_PATTERN.test(slug)) throw bad('Use 3–60 lowercase letters, numbers and single dashes.');
    if (RESERVED_SLUGS.has(slug)) throw bad('That address is reserved. Please choose another.');
    const existing = await this.prisma.invitation.findUnique({ where: { slug }, select: { id: true } });
    if (existing && existing.id !== exceptId) throw new ConflictException({ code: ErrorCode.CONFLICT, message: 'That web address is already taken.', errors: { slug: ['Already taken'] } });
  }

  private async uniqueSlug(base: string) {
    const clean = base.replace(/^-+|-+$/g, '').slice(0, 50) || 'invitation';
    const root = RESERVED_SLUGS.has(clean) || clean.length < 3 ? `${clean}-invite` : clean;
    for (let i = 0; i < 20; i++) {
      const candidate = i === 0 ? root : `${root}-${i + 1}`;
      if (!(await this.prisma.invitation.findUnique({ where: { slug: candidate }, select: { id: true } }))) return candidate;
    }
    return `${root}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

/** Luhn checksum, as card networks use, so the demo form rejects mistyped numbers. */
function luhnValid(digits: string) {
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return sum % 10 === 0;
}
