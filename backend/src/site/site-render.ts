import { Event, Prisma, TemplateField, TemplateSection } from '@prisma/client';
import { CORE_FIELDS, CoreFieldKey, InvitationSettings } from './site.constants';
import { mergeTheme, normaliseTemplateSettings } from './site-validation';

export const TEMPLATE_STRUCTURE_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  sections: { orderBy: { sortOrder: 'asc' } },
  fields: { orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.TemplateInclude;

export type TemplateWithStructure = Prisma.TemplateGetPayload<{ include: typeof TEMPLATE_STRUCTURE_INCLUDE }>;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);

/** Core values held on the Event row, keyed by field key (dates as ISO strings). */
export function eventCoreValues(event: Partial<Event>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, def] of Object.entries(CORE_FIELDS)) {
    const v = (event as Obj)[def.column];
    if (v === null || v === undefined) continue;
    out[key] = v instanceof Date ? v.toISOString() : v;
  }
  return out;
}

export function fieldDefaults(fields: Pick<TemplateField, 'key' | 'defaultValue'>[]): Record<string, unknown> {
  return Object.fromEntries(fields.filter((f) => f.defaultValue !== null && f.defaultValue !== undefined).map((f) => [f.key, f.defaultValue]));
}

/** Customer invitation values: template defaults → customer content → event core columns. */
export function resolveInvitationValues(fields: TemplateField[], content: unknown, event: Partial<Event>) {
  const keys = new Set(fields.map((f) => f.key));
  const own = isObj(content) ? Object.fromEntries(Object.entries(content).filter(([k]) => keys.has(k))) : {};
  return { ...fieldDefaults(fields), ...own, ...eventCoreValues(event) };
}

/** Preview values for the original template: defaults → admin sample data. */
export function resolveSampleValues(template: TemplateWithStructure) {
  const values: Record<string, unknown> = { ...fieldDefaults(template.fields), ...(isObj(template.sampleData) ? template.sampleData : {}) };
  // Keep previews alive: unless the admin pinned sample dates, show an event ~3 months ahead.
  const inDays = (days: number, hour: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };
  values.eventDate ??= inDays(90, 17);
  values.rsvpDeadline ??= inDays(60, 23);
  return values;
}

export interface GuestView {
  name: string;
  partySize: number;
  rsvpStatus: string;
  attendingCount: number | null;
  dietary: string | null;
  rsvpMessage: string | null;
  respondedAt: Date | null;
  tableNumber?: string | null;
}

export interface SitePayloadInput {
  template: TemplateWithStructure;
  mode: 'template' | 'preview' | 'live';
  values: Record<string, unknown>;
  themeOverride?: unknown;
  sectionOverrides?: unknown;
  settings: InvitationSettings;
  rsvpWindow: { open: boolean; reason: string | null };
  guest?: GuestView | null;
  slug?: string | null;
  /** Personal guest token, echoed back so the page can keep using it */
  guestToken?: string | null;
}

/** Sections that are enabled by the template and not hidden by the customer. */
export function visibleSections(sections: TemplateSection[], overrides: unknown) {
  const o = isObj(overrides) ? overrides : {};
  return sections
    .filter((s) => s.isEnabled)
    .filter((s) => !(s.customerCanHide && isObj(o[s.id]) && (o[s.id] as Obj).hidden === true))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * The single render payload consumed by the frontend website renderer.
 * Used for admin template previews, customer draft previews and the public site,
 * so all three look identical. It never contains owner / guest-list data.
 */
export function buildSitePayload(input: SitePayloadInput) {
  const { template } = input;
  const visibleKeys = new Set(template.fields.filter((f) => f.isVisible).map((f) => f.key));
  for (const k of Object.keys(CORE_FIELDS) as CoreFieldKey[]) visibleKeys.add(k);
  const hiddenKeys = new Set(template.fields.filter((f) => !f.isVisible).map((f) => f.key));
  const values = Object.fromEntries(Object.entries(input.values).filter(([k]) => visibleKeys.has(k) && !hiddenKeys.has(k)));

  return {
    mode: input.mode,
    slug: input.slug ?? null,
    template: {
      id: template.id,
      name: template.name,
      style: template.style,
      category: template.category ? { slug: template.category.slug, name: template.category.name } : null,
    },
    theme: mergeTheme(template.theme, input.themeOverride),
    sections: visibleSections(template.sections, input.sectionOverrides).map((s) => ({
      id: s.id, type: s.type, title: s.title, subtitle: s.subtitle, body: s.body, config: s.config, style: s.style,
    })),
    fields: template.fields.filter((f) => f.isVisible).map((f) => ({ key: f.key, label: f.label, type: f.type })),
    values,
    rsvp: { ...input.settings, ...input.rsvpWindow, deadline: (values.rsvpDeadline as string | undefined) ?? null },
    guest: input.guest ?? null,
    guestToken: input.guestToken ?? null,
  };
}

export type SitePayload = ReturnType<typeof buildSitePayload>;

export function rsvpWindow(e: { rsvpDeadline: Date | null; eventDate: Date | null; status?: string }, now = new Date()) {
  if (e.status === 'CANCELLED') return { open: false, reason: 'This event has been cancelled.' };
  if (e.rsvpDeadline && now > e.rsvpDeadline) return { open: false, reason: 'RSVPs for this event have closed.' };
  if (e.eventDate && now > e.eventDate) return { open: false, reason: 'This event has already taken place.' };
  return { open: true, reason: null as string | null };
}

/** Template preview: sample data, RSVP form shown but never submitted. */
export function buildTemplatePreview(template: TemplateWithStructure) {
  const s = normaliseTemplateSettings(template.settings).rsvp;
  return buildSitePayload({
    template,
    mode: 'template',
    values: resolveSampleValues(template),
    settings: { allowOpenRsvp: s.allowOpenRsvp, collectAttendingCount: s.collectAttendingCount, collectDietary: s.collectDietary, collectMessage: s.collectMessage, allowUpdates: true, maxPartySize: s.maxPartySize },
    rsvpWindow: { open: true, reason: null },
  });
}
