import type { SitePayload, SiteTheme } from '../../site/types';
import { cleanValue } from '../../components/fields/FieldInput';
import { resolveTheme } from '../../site/theme';
import type { AdminTemplate, FieldType, SectionType, TemplateField, TemplateSection, TemplateSettings } from '../../types/domain';

export type BuilderSection = TemplateSection & { uid: string };
export type BuilderField = TemplateField & { uid: string; isNew?: boolean };

export interface BuilderState {
  name: string;
  slug: string;
  description: string;
  style: string;
  categoryId: string;
  thumbnailUrl: string | null;
  sortOrder: number;
  price: number;
  theme: SiteTheme;
  settings: TemplateSettings;
  sampleData: Record<string, unknown>;
  sections: BuilderSection[];
  fields: BuilderField[];
}

let n = 0;
export const uid = () => `u${Date.now().toString(36)}${(n++).toString(36)}`;

export function fromTemplate(t: AdminTemplate): BuilderState {
  return {
    name: t.name, slug: t.slug, description: t.description ?? '', style: t.style ?? '', categoryId: t.categoryId ?? '', thumbnailUrl: t.thumbnailUrl,
    sortOrder: t.sortOrder, price: t.price ?? 0, theme: resolveTheme(t.theme), settings: t.settings, sampleData: t.sampleData ?? {},
    sections: (t.sections ?? []).map((s) => ({ ...s, config: s.config ?? {}, style: s.style ?? {}, uid: s.id ?? uid() })),
    fields: (t.fields ?? []).map((f) => ({ ...f, options: f.options ?? [], validation: f.validation ?? {}, uid: f.id ?? uid() })),
  };
}

/** Payload for the structure endpoint (ids kept so customer overrides stay attached). */
export function structureBody(s: BuilderState): { sections: TemplateSection[]; fields: TemplateField[] } {
  return {
    sections: s.sections.map(({ uid: _u, sortOrder: _o, ...sec }) => ({
      ...sec, title: sec.title || null, subtitle: sec.subtitle || null, body: sec.body || null,
      style: Object.fromEntries(Object.entries(sec.style).filter(([, v]) => v !== '' && v !== null && v !== undefined)),
    })) as TemplateSection[],
    fields: s.fields.map(({ uid: _u, isNew: _n, id: _i, ...f }) => ({
      ...f, groupName: f.groupName || null, helpText: f.helpText || null, placeholder: f.placeholder || null,
      defaultValue: ((v) => (v === undefined || (Array.isArray(v) && !v.length) ? null : v))(cleanValue(f.type, f.defaultValue)),
      validation: Object.fromEntries(Object.entries(f.validation ?? {}).filter(([, v]) => typeof v === 'number' && !Number.isNaN(v))),
      options: f.type === 'SELECT' ? f.options : [],
    })) as TemplateField[],
  };
}

/** Client-side mirror of the server's template preview — instant preview of unsaved edits. */
export function localPreview(s: BuilderState, category: { slug: string; name: string } | null): SitePayload {
  const values: Record<string, unknown> = {};
  for (const f of s.fields) if (f.defaultValue !== null && f.defaultValue !== undefined && f.defaultValue !== '') values[f.key] = f.defaultValue;
  Object.assign(values, s.sampleData);
  const at = (days: number, hour: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(hour, 0, 0, 0); return d.toISOString(); };
  values.eventDate ??= at(90, 17);
  values.rsvpDeadline ??= at(60, 23);
  const hidden = new Set(s.fields.filter((f) => !f.isVisible).map((f) => f.key));
  for (const k of hidden) delete values[k];
  const r = s.settings.rsvp;
  return {
    mode: 'template', slug: null,
    template: { id: 'preview', name: s.name, style: s.style, category },
    theme: s.theme,
    sections: s.sections.filter((x) => x.isEnabled).map((x) => ({ id: x.id ?? x.uid, type: x.type, title: x.title, subtitle: x.subtitle, body: x.body, config: x.config, style: x.style })),
    fields: s.fields.filter((f) => f.isVisible).map((f) => ({ key: f.key, label: f.label, type: f.type })),
    values,
    rsvp: { ...r, allowUpdates: true, open: true, reason: null, deadline: (values.rsvpDeadline as string) ?? null },
    guest: null, guestToken: null,
  };
}

export const newSection = (type: SectionType): BuilderSection => ({
  uid: uid(), type, title: null, subtitle: null, body: null, isEnabled: true, customerCanHide: type !== 'HERO' && type !== 'RSVP', config: type === 'LOCATION' ? { showMap: true } : type === 'HERO' ? { showDate: true } : {}, style: {},
});

export const newField = (): BuilderField => ({
  uid: uid(), isNew: true, key: '', label: 'New field', type: 'TEXT' as FieldType, groupName: null, helpText: null, placeholder: null,
  isRequired: false, isEditable: true, isVisible: true, defaultValue: null, validation: {}, options: [],
});

export const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};
