import { BadRequestException } from '@nestjs/common';
import { ErrorCode } from '../common/errors';
import {
  ANIMATION_LEVELS, BODY_FONTS, CORE_MAX_LENGTH, CUSTOMER_COLOR_KEYS, CUSTOMER_FONT_KEYS, DECORATIONS, DEFAULT_TEMPLATE_SETTINGS, DEFAULT_THEME,
  FieldType, HEADING_FONTS, HERO_LAYOUTS, HEX_COLOR, InvitationSettings, isCoreKey, OPENINGS, PRESETS, RADII, SiteTheme, TemplateSettings,
} from './site.constants';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const oneOf = <T extends readonly string[]>(list: T, v: unknown): v is T[number] => typeof v === 'string' && (list as readonly string[]).includes(v);

export const validationError = (errors: Record<string, string>, message = 'Please check the highlighted fields.') =>
  new BadRequestException({
    code: ErrorCode.VALIDATION_FAILED,
    message,
    errors: Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, [v]])),
  });

// ======================================================================= theme

const THEME_RULES: { [K in keyof SiteTheme]: (v: unknown) => boolean } = {
  preset: (v) => oneOf(PRESETS, v),
  primary: (v) => typeof v === 'string' && HEX_COLOR.test(v),
  accent: (v) => typeof v === 'string' && HEX_COLOR.test(v),
  background: (v) => typeof v === 'string' && HEX_COLOR.test(v),
  surface: (v) => typeof v === 'string' && HEX_COLOR.test(v),
  text: (v) => typeof v === 'string' && HEX_COLOR.test(v),
  headingFont: (v) => oneOf(HEADING_FONTS, v),
  bodyFont: (v) => oneOf(BODY_FONTS, v),
  decoration: (v) => oneOf(DECORATIONS, v),
  heroLayout: (v) => oneOf(HERO_LAYOUTS, v),
  opening: (v) => oneOf(OPENINGS, v),
  animation: (v) => oneOf(ANIMATION_LEVELS, v),
  radius: (v) => oneOf(RADII, v),
  effects3d: (v) => typeof v === 'boolean',
  darkMode: (v) => typeof v === 'boolean',
};

/** Validates a (partial) theme object. Unknown keys or bad values → 400 with per-key errors. */
export function validateThemePatch(input: unknown, prefix = 'theme'): Partial<SiteTheme> {
  if (input === undefined || input === null) return {};
  if (!isObj(input)) throw validationError({ [prefix]: 'Theme must be an object' });
  const errors: Record<string, string> = {};
  const out: Obj = {};
  for (const [k, v] of Object.entries(input)) {
    const rule = THEME_RULES[k as keyof SiteTheme];
    if (!rule) errors[`${prefix}.${k}`] = 'Unknown theme setting';
    else if (!rule(v)) errors[`${prefix}.${k}`] = 'Invalid value';
    else out[k] = typeof v === 'string' && k !== 'headingFont' && k !== 'bodyFont' && HEX_COLOR.test(v) ? v.toUpperCase() : v;
  }
  if (Object.keys(errors).length) throw validationError(errors);
  return out as Partial<SiteTheme>;
}

/** Template theme, overridden by the customer's allowed choices. Invalid stored keys are ignored. */
export function mergeTheme(templateTheme: unknown, override?: unknown): SiteTheme {
  const pick = (src: unknown) =>
    isObj(src) ? Object.fromEntries(Object.entries(src).filter(([k, v]) => THEME_RULES[k as keyof SiteTheme]?.(v))) : {};
  return { ...DEFAULT_THEME, ...pick(templateTheme), ...pick(override) } as SiteTheme;
}

/** Customers may only change colours / fonts, and only when the template allows it. */
export function validateCustomerTheme(input: unknown, allowed: TemplateSettings['customer']): Partial<SiteTheme> {
  const patch = validateThemePatch(input);
  const errors: Record<string, string> = {};
  for (const k of Object.keys(patch)) {
    const isColor = (CUSTOMER_COLOR_KEYS as readonly string[]).includes(k);
    const isFont = (CUSTOMER_FONT_KEYS as readonly string[]).includes(k);
    if (!(isColor && allowed.colors) && !(isFont && allowed.fonts)) errors[`theme.${k}`] = 'This design setting is locked by the template';
  }
  if (Object.keys(errors).length) throw validationError(errors, 'Some design settings are locked by this template.');
  return patch;
}

// ==================================================================== settings

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const intIn = (v: unknown, d: number, min: number, max: number) => (Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : d);

export function normaliseTemplateSettings(input: unknown): TemplateSettings {
  const s = isObj(input) ? input : {};
  const c = isObj(s.customer) ? s.customer : {};
  const r = isObj(s.rsvp) ? s.rsvp : {};
  const d = DEFAULT_TEMPLATE_SETTINGS;
  return {
    customer: { colors: bool(c.colors, d.customer.colors), fonts: bool(c.fonts, d.customer.fonts), sections: bool(c.sections, d.customer.sections) },
    rsvp: {
      collectAttendingCount: bool(r.collectAttendingCount, d.rsvp.collectAttendingCount),
      collectDietary: bool(r.collectDietary, d.rsvp.collectDietary),
      collectMessage: bool(r.collectMessage, d.rsvp.collectMessage),
      maxPartySize: intIn(r.maxPartySize, d.rsvp.maxPartySize, 1, 20),
      allowOpenRsvp: bool(r.allowOpenRsvp, d.rsvp.allowOpenRsvp),
    },
  };
}

/** Effective RSVP settings: the invitation owner's choices over the template's defaults. */
export function resolveInvitationSettings(templateSettings: unknown, own: unknown): InvitationSettings {
  const t = normaliseTemplateSettings(templateSettings).rsvp;
  const o = isObj(own) ? own : {};
  return {
    allowOpenRsvp: bool(o.allowOpenRsvp, t.allowOpenRsvp),
    collectAttendingCount: bool(o.collectAttendingCount, t.collectAttendingCount),
    collectDietary: bool(o.collectDietary, t.collectDietary),
    collectMessage: bool(o.collectMessage, t.collectMessage),
    allowUpdates: bool(o.allowUpdates, true),
    maxPartySize: intIn(o.maxPartySize, t.maxPartySize, 1, 20),
  };
}

// ====================================================================== fields

export interface FieldDef {
  key: string;
  label: string;
  type: string;
  isRequired: boolean;
  isEditable: boolean;
  isVisible: boolean;
  defaultValue: unknown;
  validation: unknown;
  options: unknown;
}

export interface ValueContext {
  /** Decides whether an image URL may be used (customer: own event media / template assets). */
  isAllowedImage: (url: string) => boolean;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+()\d\s.-]{5,30}$/;
const LIST_LIMITS = { time: 40, endTime: 40, title: 150, subtitle: 150, description: 800, image: 500, url: 500, icon: 40 } as const;

function asHttpsUrl(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 500) return null;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

const isEmpty = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

/**
 * Validates one value against its field definition.
 * Returns the normalised value (null clears it) or throws a 400 keyed by the field key.
 */
export function validateFieldValue(field: FieldDef, raw: unknown, ctx: ValueContext): unknown {
  const fail = (msg: string): never => {
    throw validationError({ [field.key]: msg });
  };
  if (isEmpty(raw)) return null;

  const rules = isObj(field.validation) ? field.validation : {};
  const minLength = Number.isInteger(rules.minLength) ? (rules.minLength as number) : 0;
  const coreMax = isCoreKey(field.key) ? CORE_MAX_LENGTH[field.key] : undefined;
  const defaultMax = field.type === 'TEXTAREA' ? 2000 : 200;
  const maxLength = Math.min(Number.isInteger(rules.maxLength) ? (rules.maxLength as number) : defaultMax, coreMax ?? Infinity, 5000);

  const text = (): string => {
    if (typeof raw !== 'string') fail(`${field.label} must be text`);
    const s = (raw as string).trim();
    if (s.length < minLength) fail(`${field.label} must be at least ${minLength} characters`);
    if (s.length > maxLength) fail(`${field.label} must be ${maxLength} characters or fewer`);
    return s;
  };
  const image = (v: unknown): string => {
    if (typeof v !== 'string' || v.length > 500 || !ctx.isAllowedImage(v)) fail(`${field.label}: please choose an image you uploaded`);
    return v as string;
  };

  switch (field.type as FieldType) {
    case 'TEXT':
    case 'TEXTAREA':
      return text();
    case 'EMAIL': {
      const s = text().toLowerCase();
      if (!EMAIL_RE.test(s)) fail(`${field.label} must be a valid email address`);
      return s;
    }
    case 'PHONE': {
      const s = text();
      if (!PHONE_RE.test(s)) fail(`${field.label} must be a valid phone number`);
      return s;
    }
    case 'URL':
      return asHttpsUrl(raw) ?? fail(`${field.label} must be a full https:// link`);
    case 'DATE':
      if (typeof raw !== 'string' || !DATE_RE.test(raw) || isNaN(Date.parse(raw))) fail(`${field.label} must be a date (YYYY-MM-DD)`);
      return raw;
    case 'TIME':
      if (typeof raw !== 'string' || !TIME_RE.test(raw)) fail(`${field.label} must be a time (HH:MM)`);
      return raw;
    case 'DATETIME': {
      const d = typeof raw === 'string' || raw instanceof Date ? new Date(raw as string) : null;
      if (!d || isNaN(d.getTime())) fail(`${field.label} must be a valid date and time`);
      return d!.toISOString();
    }
    case 'NUMBER': {
      const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
      if (!Number.isFinite(n)) fail(`${field.label} must be a number`);
      if (typeof rules.min === 'number' && n < rules.min) fail(`${field.label} must be at least ${rules.min}`);
      if (typeof rules.max === 'number' && n > rules.max) fail(`${field.label} must be at most ${rules.max}`);
      return n;
    }
    case 'SELECT': {
      const options = Array.isArray(field.options) ? field.options.map(String) : [];
      if (typeof raw !== 'string' || !options.includes(raw)) fail(`${field.label}: choose one of the listed options`);
      return raw;
    }
    case 'COLOR':
      if (typeof raw !== 'string' || !HEX_COLOR.test(raw)) fail(`${field.label} must be a hex colour like #B8894D`);
      return (raw as string).toUpperCase();
    case 'IMAGE':
      return image(raw);
    case 'GALLERY': {
      if (!Array.isArray(raw)) fail(`${field.label} must be a list of images`);
      const max = typeof rules.max === 'number' ? Math.min(rules.max, 40) : 30;
      if ((raw as unknown[]).length > max) fail(`${field.label} can have up to ${max} images`);
      return (raw as unknown[]).map(image);
    }
    case 'LIST': {
      if (!Array.isArray(raw)) fail(`${field.label} must be a list`);
      const max = typeof rules.max === 'number' ? Math.min(rules.max, 50) : 30;
      if ((raw as unknown[]).length > max) fail(`${field.label} can have up to ${max} items`);
      return (raw as unknown[]).map((item, i) => {
        if (!isObj(item)) fail(`${field.label} item ${i + 1} is invalid`);
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(item as Obj)) {
          if (!(k in LIST_LIMITS)) fail(`${field.label} item ${i + 1}: unknown property “${k}”`);
          if (v === null || v === undefined || v === '') continue;
          if (typeof v !== 'string') fail(`${field.label} item ${i + 1}: ${k} must be text`);
          const s = (v as string).trim();
          if (s.length > LIST_LIMITS[k as keyof typeof LIST_LIMITS]) fail(`${field.label} item ${i + 1}: ${k} is too long`);
          out[k] = k === 'image' ? image(s) : k === 'url' ? (asHttpsUrl(s) ?? fail(`${field.label} item ${i + 1} link must use HTTPS`)) : s;
        }
        if (!out.title && !out.description) fail(`${field.label} item ${i + 1} needs a title or description`);
        return out;
      });
    }
    default:
      return fail(`${field.label} has an unsupported type`);
  }
}

/** Keys of required, visible fields that have no value. */
export function missingRequired(fields: FieldDef[], values: Record<string, unknown>): FieldDef[] {
  return fields.filter((f) => f.isRequired && f.isVisible && isEmpty(values[f.key]));
}

/** Admin-side check for default/sample values: any https URL or an uploaded file is fine for images. */
export const adminImageContext: ValueContext = {
  isAllowedImage: (url) => url.startsWith('/uploads/') || !!asHttpsUrl(url),
};
