import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ActivityType, Prisma, RequestStatus, Role, TemplateStatus } from '@prisma/client';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { TemplatesService } from '../templates/templates.service';
import { SettingsService } from '../settings/settings.service';
import { MailService } from '../mail/mail.service';
import { AuthUser } from '../common/types/auth-user';
import { apiError, ErrorCode } from '../common/errors';
import { CreateRequestDto, RequestQueryDto, UpdateRequestDto } from './dto';

/** Admin decisions allowed from each status. */
export const REQUEST_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  PENDING: [RequestStatus.APPROVED, RequestStatus.REJECTED, RequestStatus.NEEDS_INFORMATION],
  NEEDS_INFORMATION: [RequestStatus.APPROVED, RequestStatus.REJECTED, RequestStatus.PENDING],
  APPROVED: [RequestStatus.REJECTED],
  REJECTED: [RequestStatus.APPROVED, RequestStatus.PENDING],
  CANCELLED: [],
};

const LABEL: Record<RequestStatus, string> = {
  PENDING: 'Pending', NEEDS_INFORMATION: 'Needs information', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled',
};

const OPEN: RequestStatus[] = [RequestStatus.PENDING, RequestStatus.NEEDS_INFORMATION];

const REQUEST_INCLUDE = {
  template: { select: { id: true, name: true, style: true, status: true, theme: true, category: { select: { id: true, name: true, slug: true } } } },
  event: { select: { id: true, title: true, invitation: { select: { id: true, slug: true, status: true } } } },
} satisfies Prisma.TemplateRequestInclude;

/**
 * Template request approval workflow.
 *  - Customers submit / edit / cancel their own requests (owner taken from the token).
 *  - Admins approve, reject or ask for information. Transitions are compare-and-set
 *    on the current status, so concurrent decisions cannot both succeed.
 *  - Only APPROVED requests can become an invitation (enforced in InvitationsService).
 */
@Injectable()
export class RequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly templates: TemplatesService,
    private readonly settings: SettingsService,
    private readonly mail: MailService,
  ) {}

  // ================================================================ customer

  async listMine(customerId: string) {
    return this.prisma.templateRequest.findMany({ where: { customerId }, include: REQUEST_INCLUDE, orderBy: { createdAt: 'desc' } });
  }

  async getMine(id: string, customerId: string) {
    const r = await this.ownedOrThrow(id, customerId);
    const activities = await this.prisma.requestActivity.findMany({ where: { requestId: r.id, isInternal: false }, orderBy: { createdAt: 'asc' } });
    return { ...r, activities };
  }

  async create(user: AuthUser, dto: CreateRequestDto) {
    const { maxEventsPerCustomer } = await this.settings.get();
    const open = await this.prisma.templateRequest.count({ where: { customerId: user.id, status: { in: OPEN } } });
    if (open >= maxEventsPerCustomer) {
      throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, `You can have up to ${maxEventsPerCustomer} requests waiting for review.`));
    }
    await this.templates.findPublishedOrThrow(dto.templateId);
    const { details, ...rest } = dto;
    const r = await this.prisma.templateRequest.create({
      data: {
        ...rest,
        customerId: user.id,
        status: RequestStatus.PENDING,
        details: cleanDetails(details),
        activities: { create: { actorRole: Role.CUSTOMER, actorName: user.name, type: ActivityType.SUBMITTED, status: RequestStatus.PENDING, message: dto.specialRequirements ?? null } },
      },
      include: REQUEST_INCLUDE,
    });
    await this.notifyAdmins(`New template request: ${r.eventTitle}`, `${user.name} requested “${r.template.name}” for “${r.eventTitle}”.`, `/admin/requests/${r.id}`);
    return r;
  }

  /** Editable while waiting for review. Replying to an information request sends it back to PENDING. */
  async update(id: string, user: AuthUser, dto: UpdateRequestDto) {
    const r = await this.ownedOrThrow(id, user.id);
    if (!OPEN.includes(r.status)) throw new ConflictException(apiError(ErrorCode.CONFLICT, `This request is ${LABEL[r.status].toLowerCase()} and can no longer be edited.`));
    if (dto.templateId && dto.templateId !== r.templateId) await this.templates.findPublishedOrThrow(dto.templateId);
    const { details, ...rest } = dto;
    const backToPending = r.status === RequestStatus.NEEDS_INFORMATION;
    const updated = await this.prisma.templateRequest.update({
      where: { id: r.id },
      data: {
        ...rest,
        ...(details ? { details: cleanDetails({ ...(r.details as object), ...details }) } : {}),
        ...(backToPending ? { status: RequestStatus.PENDING } : {}),
        activities: {
          create: [
            { actorRole: Role.CUSTOMER, actorName: user.name, type: ActivityType.UPDATED, message: 'Updated the request details' },
            ...(backToPending ? [{ actorRole: Role.CUSTOMER, actorName: user.name, type: ActivityType.STATUS_CHANGED, status: RequestStatus.PENDING }] : []),
          ],
        },
      },
      include: REQUEST_INCLUDE,
    });
    if (backToPending) await this.notifyAdmins(`Information provided: ${r.eventTitle}`, `${user.name} updated their request.`, `/admin/requests/${r.id}`);
    return updated;
  }

  async message(id: string, user: AuthUser, message: string) {
    const r = await this.ownedOrThrow(id, user.id);
    if (r.status === RequestStatus.CANCELLED) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This request was cancelled.'));
    const backToPending = r.status === RequestStatus.NEEDS_INFORMATION;
    await this.prisma.$transaction([
      this.prisma.requestActivity.create({ data: { requestId: r.id, actorRole: Role.CUSTOMER, actorName: user.name, type: ActivityType.MESSAGE, message } }),
      ...(backToPending
        ? [
            this.prisma.templateRequest.update({ where: { id: r.id }, data: { status: RequestStatus.PENDING } }),
            this.prisma.requestActivity.create({ data: { requestId: r.id, actorRole: Role.CUSTOMER, actorName: user.name, type: ActivityType.STATUS_CHANGED, status: RequestStatus.PENDING } }),
          ]
        : []),
    ]);
    await this.notifyAdmins(`Message about “${r.eventTitle}”`, `${user.name}: ${message}`, `/admin/requests/${r.id}`);
    return this.getMine(id, user.id);
  }

  async cancel(id: string, user: AuthUser) {
    const r = await this.ownedOrThrow(id, user.id);
    if (!OPEN.includes(r.status)) throw new ConflictException(apiError(ErrorCode.CONFLICT, `A request that is ${LABEL[r.status].toLowerCase()} cannot be cancelled.`));
    const done = await this.prisma.templateRequest.updateMany({ where: { id: r.id, status: { in: OPEN } }, data: { status: RequestStatus.CANCELLED } });
    if (done.count !== 1) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This request has just been reviewed. Please refresh.'));
    await this.prisma.requestActivity.create({ data: { requestId: r.id, actorRole: Role.CUSTOMER, actorName: user.name, type: ActivityType.STATUS_CHANGED, status: RequestStatus.CANCELLED } });
    return this.getMine(id, user.id);
  }

  // =================================================================== admin

  async adminList(q: RequestQueryDto) {
    const where: Prisma.TemplateRequestWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.categoryId ? { template: { categoryId: q.categoryId } } : {}),
      ...(q.q
        ? { OR: [{ eventTitle: { contains: q.q, mode: 'insensitive' } }, { customer: { name: { contains: q.q, mode: 'insensitive' } } }, { customer: { email: { contains: q.q, mode: 'insensitive' } } }, { template: { name: { contains: q.q, mode: 'insensitive' } } }] }
        : {}),
    };
    const [items, total, grouped] = await this.prisma.$transaction([
      this.prisma.templateRequest.findMany({
        where,
        include: { ...REQUEST_INCLUDE, customer: { select: { id: true, name: true, email: true } } },
        orderBy: [{ createdAt: 'desc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
      this.prisma.templateRequest.count({ where }),
      this.prisma.templateRequest.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
    ]);
    const counts = Object.fromEntries(Object.values(RequestStatus).map((s) => [s, 0])) as Record<RequestStatus, number>;
    for (const g of grouped) counts[g.status] = (g._count as { _all: number })._all;
    return { items, total, page: q.page, pageSize: q.pageSize, counts };
  }

  async adminDetail(id: string) {
    const r = isUUID(id)
      ? await this.prisma.templateRequest.findUnique({
          where: { id },
          include: { ...REQUEST_INCLUDE, customer: { select: { id: true, name: true, email: true, createdAt: true } }, activities: { orderBy: { createdAt: 'asc' } } },
        })
      : null;
    if (!r) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Request not found.'));
    const allowed = REQUEST_TRANSITIONS[r.status].filter((s) => !(r.status === RequestStatus.APPROVED && s === RequestStatus.REJECTED && r.eventId));
    return { ...r, allowedTransitions: allowed };
  }

  async review(id: string, admin: AuthUser, status: RequestStatus, message?: string | null) {
    const r = await this.adminDetail(id);
    if (r.status === status) return r;
    if (!r.allowedTransitions.includes(status)) {
      throw new ConflictException(apiError(ErrorCode.CONFLICT, `A request that is “${LABEL[r.status]}” can’t be moved to “${LABEL[status]}”.`));
    }
    if ((status === RequestStatus.REJECTED || status === RequestStatus.NEEDS_INFORMATION) && !message) {
      throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: 'Please add a note for the customer.', errors: { message: ['A note is required'] } });
    }
    if (status === RequestStatus.APPROVED && r.template.status === TemplateStatus.ARCHIVED) {
      throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This template is archived. Restore it before approving requests for it.'));
    }

    await this.prisma.$transaction(async (tx) => {
      // Compare-and-set: fails if someone else changed the status meanwhile.
      const done = await tx.templateRequest.updateMany({
        // Revoking an approval is only possible before the customer created their invitation.
        where: { id, status: r.status, ...(r.status === RequestStatus.APPROVED ? { eventId: null } : {}) },
        data: { status, responseNote: message ?? null, reviewedByName: admin.name, reviewedAt: new Date() },
      });
      if (done.count !== 1) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This request was changed by someone else. Please refresh.'));
      await tx.requestActivity.create({ data: { requestId: id, actorRole: Role.ADMIN, actorName: admin.name, type: ActivityType.STATUS_CHANGED, status, message: message ?? null } });
    });

    const subject: Partial<Record<RequestStatus, string>> = {
      APPROVED: `Your request for “${r.eventTitle}” is approved`,
      REJECTED: `Update on your request for “${r.eventTitle}”`,
      NEEDS_INFORMATION: `We need a little more information about “${r.eventTitle}”`,
    };
    const body: Partial<Record<RequestStatus, string>> = {
      APPROVED: `Good news! You can now create your invitation website from the “${r.template.name}” template.`,
      REJECTED: 'Unfortunately we could not approve this request.',
      NEEDS_INFORMATION: 'Please open your request and reply with the details below.',
    };
    if (subject[status]) {
      await this.mail.sendNotification(r.customer.email, r.customer.name, subject[status]!, `${body[status]}${message ? `\n\nNote from our team: ${message}` : ''}`, `/customer/requests/${id}`);
    }
    return this.adminDetail(id);
  }

  /** Internal admin note (never shown to the customer) or a message to the customer. */
  async adminNote(id: string, admin: AuthUser, message: string, internal: boolean) {
    const r = await this.adminDetail(id);
    await this.prisma.requestActivity.create({
      data: { requestId: id, actorRole: Role.ADMIN, actorName: admin.name, type: internal ? ActivityType.NOTE : ActivityType.MESSAGE, message, isInternal: internal },
    });
    if (!internal) await this.mail.sendNotification(r.customer.email, r.customer.name, `A message about “${r.eventTitle}”`, message, `/customer/requests/${id}`);
    return this.adminDetail(id);
  }

  // ================================================================= helpers

  async ownedOrThrow(id: string, customerId: string) {
    const r = isUUID(id) ? await this.prisma.templateRequest.findFirst({ where: { id, customerId }, include: REQUEST_INCLUDE }) : null;
    if (!r) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Request not found.'));
    return r;
  }

  private async notifyAdmins(subject: string, text: string, path: string) {
    const admins = await this.prisma.user.findMany({ where: { role: Role.ADMIN, isActive: true }, select: { email: true, name: true } });
    await Promise.all(admins.map((a) => this.mail.sendNotification(a.email, a.name, subject, text, path)));
  }
}

function cleanDetails(details: object | undefined): Prisma.InputJsonValue {
  return Object.fromEntries(Object.entries(details ?? {}).filter(([, v]) => typeof v === 'string' && v.trim() !== ''));
}
