import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Event, MediaScope, Prisma } from '@prisma/client';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { UploadsService } from '../uploads/uploads.service';
import { apiError, ErrorCode } from '../common/errors';

const MAX_FILES_PER_EVENT = 120;
const MEDIA_SELECT = { id: true, scope: true, url: true, mimeType: true, sizeBytes: true, originalName: true, createdAt: true, templateId: true, eventId: true } satisfies Prisma.MediaSelect;

const safeName = (n?: string) => (n ? n.replace(/[^\w.\- ]+/g, '').slice(0, 200) || null : null);

/**
 * Media library. Binary files go to the storage driver; this table stores metadata + URL.
 * Customers can only touch media of events they own; admins manage template / library assets.
 */
@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploads: UploadsService,
  ) {}

  // ---------------------------------------------------------------- customer

  async uploadForEvent(event: Event, ownerId: string, file: Express.Multer.File | undefined) {
    if ((await this.prisma.media.count({ where: { eventId: event.id } })) >= MAX_FILES_PER_EVENT) {
      throw new ForbiddenException(apiError(ErrorCode.FORBIDDEN, `An event can store up to ${MAX_FILES_PER_EVENT} photos. Delete some to upload more.`));
    }
    const stored = await this.uploads.store(file, 'events');
    return this.prisma.media.create({
      data: { ownerId, scope: MediaScope.EVENT, eventId: event.id, url: stored.url, storageKey: stored.key, driver: stored.driver, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes, originalName: safeName(file?.originalname) },
      select: MEDIA_SELECT,
    });
  }

  listForEvent(event: Event) {
    return this.prisma.media.findMany({ where: { eventId: event.id }, select: MEDIA_SELECT, orderBy: { createdAt: 'desc' } });
  }

  async removeFromEvent(event: Event, mediaId: string) {
    const m = isUUID(mediaId) ? await this.prisma.media.findFirst({ where: { id: mediaId, eventId: event.id } }) : null;
    if (!m) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Photo not found.'));
    if (await this.isUsedByInvitation(m.url, event.id)) {
      throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This photo is used on your invitation website. Remove it from the website first.'));
    }
    await this.prisma.media.delete({ where: { id: m.id } });
    await this.uploads.removeStored(m.storageKey, m.driver);
  }

  // ------------------------------------------------------------------- admin

  async adminUpload(adminId: string, file: Express.Multer.File | undefined, scope: MediaScope, templateId?: string | null) {
    if (scope !== MediaScope.TEMPLATE && scope !== MediaScope.LIBRARY) throw new BadRequestException(apiError(ErrorCode.VALIDATION_FAILED, 'Admins upload template or library assets.'));
    if (scope === MediaScope.TEMPLATE) {
      if (!templateId || !isUUID(templateId) || !(await this.prisma.template.findUnique({ where: { id: templateId } }))) {
        throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: 'Choose the template this asset belongs to.', errors: { templateId: ['Template not found'] } });
      }
    }
    const stored = await this.uploads.store(file, scope === MediaScope.TEMPLATE ? 'templates' : 'library');
    return this.prisma.media.create({
      data: { ownerId: adminId, scope, templateId: scope === MediaScope.TEMPLATE ? templateId : null, url: stored.url, storageKey: stored.key, driver: stored.driver, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes, originalName: safeName(file?.originalname) },
      select: MEDIA_SELECT,
    });
  }

  async adminList(q: { scope?: MediaScope; templateId?: string; page: number; pageSize: number }) {
    const where: Prisma.MediaWhereInput = {
      ...(q.scope ? { scope: q.scope } : { scope: { in: [MediaScope.TEMPLATE, MediaScope.LIBRARY] } }),
      ...(q.templateId ? { templateId: q.templateId } : {}),
    };
    const [items, total, totals] = await this.prisma.$transaction([
      this.prisma.media.findMany({ where, select: { ...MEDIA_SELECT, template: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' }, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.media.count({ where }),
      this.prisma.media.aggregate({ _sum: { sizeBytes: true }, _count: { _all: true } }),
    ]);
    return { items, total, page: q.page, pageSize: q.pageSize, storage: { files: totals._count._all, bytes: totals._sum.sizeBytes ?? 0 } };
  }

  async adminRemove(id: string) {
    const m = isUUID(id) ? await this.prisma.media.findFirst({ where: { id, scope: { in: [MediaScope.TEMPLATE, MediaScope.LIBRARY] } } }) : null;
    if (!m) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Asset not found.'));
    if (await this.isUsedByTemplates(m.url)) {
      throw new ConflictException(apiError(ErrorCode.CONFLICT, 'This asset is used by a template or invitation. Replace it there before deleting.'));
    }
    await this.prisma.media.delete({ where: { id: m.id } });
    await this.uploads.removeStored(m.storageKey, m.driver);
  }

  // ----------------------------------------------------------------- shared

  /**
   * Image URLs a customer may place on an invitation: their own event uploads,
   * assets attached to the invitation's template, the global library and the
   * template's own default images.
   */
  async allowedImageUrls(eventId: string, templateId: string): Promise<Set<string>> {
    const [media, fields] = await Promise.all([
      this.prisma.media.findMany({ where: { OR: [{ eventId }, { templateId }, { scope: MediaScope.LIBRARY }] }, select: { url: true } }),
      this.prisma.templateField.findMany({ where: { templateId, type: { in: ['IMAGE', 'GALLERY'] } }, select: { defaultValue: true } }),
    ]);
    const urls = new Set(media.map((m) => m.url));
    for (const f of fields) {
      const v = f.defaultValue;
      if (typeof v === 'string') urls.add(v);
      if (Array.isArray(v)) v.forEach((x) => typeof x === 'string' && urls.add(x));
    }
    return urls;
  }

  private async isUsedByInvitation(url: string, eventId: string) {
    const pattern = `%${url.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    const rows = await this.prisma.$queryRaw<{ n: bigint }[]>`
      SELECT count(*)::bigint AS n FROM invitations WHERE event_id = ${eventId}::uuid AND content::text LIKE ${pattern}`;
    const event = await this.prisma.event.findUnique({ where: { id: eventId }, select: { coverImageUrl: true } });
    return Number(rows[0]?.n ?? 0) > 0 || event?.coverImageUrl === url;
  }

  private async isUsedByTemplates(url: string) {
    const pattern = `%${url.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    const rows = await this.prisma.$queryRaw<{ n: bigint }[]>`
      SELECT (
        (SELECT count(*) FROM templates WHERE thumbnail_url = ${url} OR sample_data::text LIKE ${pattern} OR theme::text LIKE ${pattern}) +
        (SELECT count(*) FROM template_fields WHERE default_value::text LIKE ${pattern}) +
        (SELECT count(*) FROM template_sections WHERE style::text LIKE ${pattern}) +
        (SELECT count(*) FROM invitations WHERE content::text LIKE ${pattern}) +
        (SELECT count(*) FROM events WHERE cover_image_url = ${url})
      )::bigint AS n`;
    return Number(rows[0]?.n ?? 0) > 0;
  }
}
