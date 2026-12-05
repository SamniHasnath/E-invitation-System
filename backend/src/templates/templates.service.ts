import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TemplateStatus } from '@prisma/client';
import { isUUID } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { apiError, ErrorCode } from '../common/errors';
import { slugify } from '../common/utils/slug';
import { CORE_FIELDS, DEFAULT_THEME, isCoreKey, SECTION_STYLE } from '../site/site.constants';
import { adminImageContext, FieldDef, normaliseTemplateSettings, validateFieldValue, validateThemePatch, validationError } from '../site/site-validation';
import { buildTemplatePreview, TEMPLATE_STRUCTURE_INCLUDE } from '../site/site-render';
import { starterKitFor } from '../site/starter-kits';
import {
  CatalogQueryDto, CreateCategoryDto, CreateTemplateDto, FieldDto, SaveStructureDto, SectionDto, TemplateQueryDto, UpdateCategoryDto, UpdateTemplateDto,
} from './dto';

const CARD_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  _count: { select: { sections: true, fields: true, requests: true, invitations: true } },
} satisfies Prisma.TemplateInclude;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

@Injectable()
export class TemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  // =============================================================== catalogue

  /** Customers see only PUBLISHED templates in active categories. */
  private publishedWhere(): Prisma.TemplateWhereInput {
    return { status: TemplateStatus.PUBLISHED, OR: [{ categoryId: null }, { category: { isActive: true } }] };
  }

  async listCatalog(q: CatalogQueryDto) {
    const items = await this.prisma.template.findMany({
      where: {
        AND: [
          this.publishedWhere(),
          q.category ? { category: { slug: q.category } } : {},
          q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { style: { contains: q.q, mode: 'insensitive' } }, { description: { contains: q.q, mode: 'insensitive' } }] } : {},
        ],
      },
      include: { category: CARD_INCLUDE.category, _count: { select: { sections: { where: { isEnabled: true } } } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    const { currency, priceOf } = await this.settings.pricing();
    return items.map(({ _count, ...t }) => ({
      id: t.id, name: t.name, slug: t.slug, description: t.description, style: t.style, thumbnailUrl: t.thumbnailUrl, theme: t.theme,
      category: t.category, sectionCount: _count.sections, price: priceOf(t.price), currency,
    }));
  }

  async getCatalogTemplate(id: string) {
    const t = isUUID(id) ? await this.prisma.template.findFirst({ where: { id, ...this.publishedWhere() }, include: TEMPLATE_STRUCTURE_INCLUDE }) : null;
    if (!t) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Template not found.'));
    const { currency, priceOf } = await this.settings.pricing();
    return {
      id: t.id, name: t.name, slug: t.slug, description: t.description, style: t.style, thumbnailUrl: t.thumbnailUrl, theme: t.theme, category: t.category,
      price: priceOf(t.price), currency,
      sectionCount: t.sections.filter((s) => s.isEnabled).length,
      customization: normaliseTemplateSettings(t.settings).customer,
      editableFields: t.fields.filter((f) => f.isEditable && f.isVisible).map((f) => ({ key: f.key, label: f.label, type: f.type, groupName: f.groupName, isRequired: f.isRequired })),
      preview: buildTemplatePreview(t),
    };
  }

  async listActiveCategories() {
    const cats = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { templates: { where: { status: TemplateStatus.PUBLISHED } } } } },
    });
    return cats.map(({ _count, ...c }) => ({ ...c, publishedTemplates: _count.templates }));
  }

  async findPublishedOrThrow(id: string) {
    const t = isUUID(id) ? await this.prisma.template.findFirst({ where: { id, ...this.publishedWhere() }, include: { category: true } }) : null;
    if (!t) throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: 'Please choose an available template.', errors: { templateId: ['Template not available'] } });
    return t;
  }

  // ======================================================= admin: categories

  listAllCategories() {
    return this.prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { templates: true } } } });
  }

  async createCategory(dto: CreateCategoryDto) {
    const slug = dto.slug ?? slugify(dto.name);
    await this.assertSlugFree('category', slug);
    const { display, ...rest } = dto;
    return this.prisma.category.create({ data: { ...rest, slug, isSystem: false, display: { ...(display ?? {}) } } });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const c = await this.categoryOrThrow(id);
    if (c.isSystem) {
      if (dto.slug && dto.slug !== c.slug) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'The address of a system category cannot change.'));
      if (dto.isActive === false) throw new ConflictException(apiError(ErrorCode.CONFLICT, 'System categories are always active.'));
    }
    if (dto.slug) await this.assertSlugFree('category', dto.slug, id);
    const { display, ...rest } = dto;
    return this.prisma.category.update({
      where: { id },
      data: { ...rest, ...(display ? { display: { ...(isObj(c.display) ? c.display : {}), ...display } } : {}) },
    });
  }

  async deleteCategory(id: string) {
    const c = await this.categoryOrThrow(id);
    if (c.isSystem) throw new ConflictException(apiError(ErrorCode.CONFLICT, `“${c.name}” is one of the five main categories and cannot be deleted.`));
    await this.prisma.category.delete({ where: { id } }); // its templates stay, uncategorised
  }

  // ======================================================== admin: templates

  async listTemplates(q: TemplateQueryDto) {
    const where: Prisma.TemplateWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.q ? { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { style: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] } : {}),
    };
    const orderBy: Prisma.TemplateOrderByWithRelationInput[] =
      q.sort === 'name' ? [{ name: 'asc' }] : q.sort === 'created' ? [{ createdAt: 'desc' }] : q.sort === 'popular' ? [{ invitations: { _count: 'desc' } }, { name: 'asc' }] : [{ updatedAt: 'desc' }];
    const [items, total, byStatus] = await this.prisma.$transaction([
      this.prisma.template.findMany({ where, include: CARD_INCLUDE, orderBy, skip: (q.page - 1) * q.pageSize, take: q.pageSize }),
      this.prisma.template.count({ where }),
      this.prisma.template.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
    ]);
    const counts = Object.fromEntries(Object.values(TemplateStatus).map((s) => [s, 0])) as Record<TemplateStatus, number>;
    for (const r of byStatus) counts[r.status] = (r._count as { _all: number })._all;
    return { items, total, page: q.page, pageSize: q.pageSize, counts };
  }

  async getTemplate(id: string) {
    const t = isUUID(id) ? await this.prisma.template.findUnique({ where: { id }, include: { ...TEMPLATE_STRUCTURE_INCLUDE, _count: CARD_INCLUDE._count } }) : null;
    if (!t) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Template not found.'));
    return { ...t, settings: normaliseTemplateSettings(t.settings) };
  }

  async previewTemplate(id: string) {
    const t = isUUID(id) ? await this.prisma.template.findUnique({ where: { id }, include: TEMPLATE_STRUCTURE_INCLUDE }) : null;
    if (!t) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Template not found.'));
    return buildTemplatePreview(t);
  }

  async createTemplate(dto: CreateTemplateDto) {
    const slug = await this.uniqueSlug(dto.slug ?? slugify(dto.name), !!dto.slug);
    const category = await this.categoryOrThrow(dto.categoryId);
    const theme = { ...DEFAULT_THEME, ...validateThemePatch(dto.theme) };
    const kit = dto.withStarterSections === false ? null : starterKitFor(category.slug, theme.preset);

    const created = await this.prisma.template.create({
      data: {
        name: dto.name, slug, description: dto.description ?? null, style: dto.style ?? null, categoryId: category.id,
        thumbnailUrl: dto.thumbnailUrl ?? null, sortOrder: dto.sortOrder ?? 0, price: dto.price ?? 0,
        theme, settings: normaliseTemplateSettings(dto.settings) as unknown as Prisma.InputJsonValue,
        status: TemplateStatus.DRAFT,
        sampleData: (kit?.sample ?? {}) as Prisma.InputJsonValue,
        ...(kit
          ? {
              sections: { create: kit.sections.map((s, i) => ({ type: s.type, title: s.title ?? null, subtitle: s.subtitle ?? null, body: s.body ?? null, isEnabled: s.isEnabled ?? true, customerCanHide: s.customerCanHide ?? false, sortOrder: i, config: (s.config ?? {}) as Prisma.InputJsonValue, style: (s.style ?? {}) as Prisma.InputJsonValue })) },
              fields: { create: kit.fields.map((f, i) => this.fieldData(f as FieldDto, i)) },
            }
          : {}),
      },
    });
    return this.getTemplate(created.id);
  }

  async updateTemplate(id: string, dto: UpdateTemplateDto) {
    const t = await this.getTemplate(id);
    if (dto.slug && dto.slug !== t.slug) await this.assertSlugFree('template', dto.slug, id);
    if (dto.categoryId) await this.categoryOrThrow(dto.categoryId);
    const { theme, settings, sampleData, withStarterSections: _ignored, ...rest } = dto;

    let cleanSample: Record<string, unknown> | undefined;
    if (sampleData) {
      const byKey = new Map(t.fields.map((f) => [f.key, f as FieldDef]));
      cleanSample = {};
      for (const [k, v] of Object.entries(sampleData)) {
        const field = byKey.get(k);
        if (!field) throw validationError({ [k]: 'Unknown field' });
        const value = validateFieldValue(field, v, adminImageContext);
        if (value !== null) cleanSample[k] = value;
      }
    }

    await this.prisma.template.update({
      where: { id },
      data: {
        ...rest,
        ...(theme ? { theme: { ...(t.theme as Obj), ...validateThemePatch(theme) } } : {}),
        ...(settings ? { settings: normaliseTemplateSettings({ ...t.settings, ...settings, customer: { ...t.settings.customer, ...(settings.customer as Obj) }, rsvp: { ...t.settings.rsvp, ...(settings.rsvp as Obj) } }) as unknown as Prisma.InputJsonValue } : {}),
        ...(cleanSample ? { sampleData: cleanSample as Prisma.InputJsonValue } : {}),
      },
    });
    return this.getTemplate(id);
  }

  /**
   * Replaces the template's sections and fields atomically.
   * Existing section ids are preserved (customer invitations reference them for
   * show/hide choices); fields are matched by key.
   */
  async saveStructure(id: string, dto: SaveStructureDto) {
    const t = await this.getTemplate(id);
    this.validateStructure(dto);
    const existingIds = new Set(t.sections.map((s) => s.id));
    const keepIds = dto.sections.map((s) => s.id).filter((sid): sid is string => !!sid && existingIds.has(sid));

    await this.prisma.$transaction(async (tx) => {
      await tx.templateSection.deleteMany({ where: { templateId: id, id: { notIn: keepIds } } });
      for (const [i, s] of dto.sections.entries()) {
        const data = this.sectionData(s, i);
        if (s.id && existingIds.has(s.id)) await tx.templateSection.update({ where: { id: s.id }, data });
        else await tx.templateSection.create({ data: { ...data, templateId: id } });
      }
      await tx.templateField.deleteMany({ where: { templateId: id, key: { notIn: dto.fields.map((f) => f.key) } } });
      for (const [i, f] of dto.fields.entries()) {
        const data = this.fieldData(f, i);
        await tx.templateField.upsert({ where: { templateId_key: { templateId: id, key: f.key } }, create: { ...data, templateId: id }, update: data });
      }
      await tx.template.update({ where: { id }, data: { updatedAt: new Date() } });
    });
    return this.getTemplate(id);
  }

  async setStatus(id: string, status: TemplateStatus) {
    const t = await this.getTemplate(id);
    if (status === TemplateStatus.PUBLISHED) {
      const problems = [
        !t.categoryId && 'choose a category',
        !t.sections.some((s) => s.isEnabled) && 'enable at least one section',
        !t.sections.some((s) => s.isEnabled && s.type === 'HERO') && 'add a Hero section',
      ].filter(Boolean);
      if (problems.length) throw new BadRequestException({ code: ErrorCode.VALIDATION_FAILED, message: `Before publishing, ${problems.join(', ')}.` });
    }
    await this.prisma.template.update({
      where: { id },
      data: { status, ...(status === TemplateStatus.PUBLISHED && !t.publishedAt ? { publishedAt: new Date() } : {}) },
    });
    return this.getTemplate(id);
  }

  async duplicate(id: string) {
    const t = await this.getTemplate(id);
    const slug = await this.uniqueSlug(`${t.slug}-copy`, false);
    const copy = await this.prisma.template.create({
      data: {
        name: `${t.name} (copy)`.slice(0, 100), slug, description: t.description, style: t.style, categoryId: t.categoryId, thumbnailUrl: t.thumbnailUrl,
        theme: t.theme as Prisma.InputJsonValue, settings: t.settings as unknown as Prisma.InputJsonValue, sampleData: t.sampleData as Prisma.InputJsonValue,
        status: TemplateStatus.DRAFT, sortOrder: t.sortOrder, price: t.price,
        sections: { create: t.sections.map(({ id: _i, templateId: _t, createdAt: _c, updatedAt: _u, ...s }) => ({ ...s, config: s.config as Prisma.InputJsonValue, style: s.style as Prisma.InputJsonValue })) },
        fields: { create: t.fields.map(({ id: _i, templateId: _t, ...f }) => ({ ...f, defaultValue: (f.defaultValue ?? Prisma.DbNull) as Prisma.InputJsonValue, validation: f.validation as Prisma.InputJsonValue, options: f.options as Prisma.InputJsonValue })) },
      },
    });
    return this.getTemplate(copy.id);
  }

  async deleteTemplate(id: string) {
    const t = await this.getTemplate(id);
    if (t._count.requests > 0 || t._count.invitations > 0) {
      throw new ConflictException(apiError(ErrorCode.CONFLICT, `This template has ${t._count.requests} request(s) and ${t._count.invitations} invitation(s). Archive it instead so existing invitations keep working.`));
    }
    await this.prisma.template.delete({ where: { id } });
  }

  // ================================================================ helpers

  private validateStructure(dto: SaveStructureDto) {
    const errors: Record<string, string> = {};
    const seen = new Set<string>();
    dto.fields.forEach((f, i) => {
      if (seen.has(f.key)) errors[`fields.${i}.key`] = `Duplicate key “${f.key}”`;
      seen.add(f.key);
      if (isCoreKey(f.key) && CORE_FIELDS[f.key].type !== f.type) errors[`fields.${i}.type`] = `“${f.key}” is bound to the event and must be of type ${CORE_FIELDS[f.key].type}`;
      if (f.type === 'SELECT' && !f.options?.length) errors[`fields.${i}.options`] = 'Add at least one option';
      if (f.defaultValue !== undefined && f.defaultValue !== null) {
        try {
          validateFieldValue({ ...f, defaultValue: null, validation: f.validation ?? {}, options: f.options ?? [] } as FieldDef, f.defaultValue, adminImageContext);
        } catch {
          errors[`fields.${i}.defaultValue`] = 'Default value does not match the field type';
        }
      }
    });
    dto.sections.forEach((s, i) => {
      const style = s.style ?? {};
      for (const [k, v] of Object.entries(style)) {
        const allowed = (SECTION_STYLE as Record<string, readonly string[]>)[k];
        if (k === 'backgroundImage') {
          if (v !== null && (typeof v !== 'string' || !adminImageContext.isAllowedImage(v))) errors[`sections.${i}.style.backgroundImage`] = 'Must be an uploaded image or https URL';
        } else if (!allowed) errors[`sections.${i}.style.${k}`] = 'Unknown style setting';
        else if (!allowed.includes(v as string)) errors[`sections.${i}.style.${k}`] = 'Invalid value';
      }
      for (const [k, v] of Object.entries(s.config ?? {})) {
        const ok = typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 300);
        if (!ok || k.length > 40) errors[`sections.${i}.config.${k}`] = 'Config values must be short text, numbers or on/off';
      }
      if (Object.keys(s.config ?? {}).length > 20) errors[`sections.${i}.config`] = 'Too many settings';
    });
    if (Object.keys(errors).length) throw validationError(errors, 'Please fix the highlighted sections and fields.');
  }

  private sectionData(s: SectionDto, sortOrder: number) {
    return {
      type: s.type, title: s.title ?? null, subtitle: s.subtitle ?? null, body: s.body ?? null, isEnabled: s.isEnabled, customerCanHide: s.customerCanHide,
      sortOrder, config: (s.config ?? {}) as Prisma.InputJsonValue, style: (s.style ?? {}) as Prisma.InputJsonValue,
    };
  }

  private fieldData(f: FieldDto, sortOrder: number) {
    return {
      key: f.key, label: f.label, type: f.type, groupName: f.groupName ?? null, helpText: f.helpText ?? null, placeholder: f.placeholder ?? null,
      isRequired: f.isRequired ?? false, isEditable: f.isEditable ?? true, isVisible: f.isVisible ?? true,
      defaultValue: f.defaultValue === undefined || f.defaultValue === null ? Prisma.DbNull : (f.defaultValue as Prisma.InputJsonValue),
      validation: { ...(f.validation ?? {}) } as Prisma.InputJsonValue, options: (f.options ?? []) as Prisma.InputJsonValue, sortOrder,
    };
  }

  private async categoryOrThrow(id: string) {
    const c = isUUID(id) ? await this.prisma.category.findUnique({ where: { id } }) : null;
    if (!c) throw new NotFoundException(apiError(ErrorCode.NOT_FOUND, 'Category not found.'));
    return c;
  }

  private async uniqueSlug(base: string, strict: boolean) {
    if (strict) {
      await this.assertSlugFree('template', base);
      return base;
    }
    for (let i = 0; i < 50; i++) {
      const candidate = i === 0 ? base : `${base}-${i + 1}`;
      if (!(await this.prisma.template.findUnique({ where: { slug: candidate } }))) return candidate;
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  private async assertSlugFree(kind: 'category' | 'template', slug: string, exceptId?: string) {
    const existing = kind === 'category' ? await this.prisma.category.findUnique({ where: { slug } }) : await this.prisma.template.findUnique({ where: { slug } });
    if (existing && existing.id !== exceptId) {
      throw new ConflictException({ code: ErrorCode.CONFLICT, message: 'That slug is already in use.', errors: { slug: ['Already in use'] } });
    }
  }
}
