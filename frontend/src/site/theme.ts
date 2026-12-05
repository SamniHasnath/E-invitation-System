import type { CSSProperties } from 'react';
import { DEFAULT_THEME, type SiteTheme } from './types';

const SCRIPT_FONTS = new Set(['Great Vibes', 'Parisienne', 'Dancing Script']);
const SERIF = new Set(['Playfair Display', 'Cormorant Garamond', 'Cinzel', 'Bodoni Moda', 'DM Serif Display', 'Amiri', 'Lora']);

export const fontStack = (font: string) =>
  `'${font}', ${SCRIPT_FONTS.has(font) ? 'cursive' : SERIF.has(font) ? 'Georgia, serif' : 'ui-sans-serif, system-ui, sans-serif'}`;
export const isScript = (font: string) => SCRIPT_FONTS.has(font);

export const resolveTheme = (t?: Partial<SiteTheme> | null): SiteTheme => ({ ...DEFAULT_THEME, ...(t ?? {}) });

/** Hex (#RRGGBB) with alpha. */
export const alpha = (hex: string, a: number) => `${hex}${Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0')}`;

/** CSS custom properties the site stylesheet (site.css) reads. */
export function themeVars(theme: SiteTheme): CSSProperties {
  const radius = { none: '0px', soft: '14px', round: '28px' }[theme.radius];
  return {
    '--s-primary': theme.primary,
    '--s-accent': theme.accent,
    '--s-bg': theme.background,
    '--s-surface': theme.surface,
    '--s-text': theme.text,
    '--s-heading': fontStack(theme.headingFont),
    '--s-body': fontStack(theme.bodyFont),
    '--s-radius': radius,
    '--s-heading-scale': isScript(theme.headingFont) ? '1.3' : '1',
    '--s-heading-weight': ['Inter', 'Montserrat', 'Poppins', 'Space Grotesk', 'Fredoka'].includes(theme.headingFont) ? '600' : '500',
    colorScheme: theme.darkMode ? 'dark' : 'light',
  } as CSSProperties;
}

// ----------------------------------------------------------------- formatting

const isIsoDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v);

export const longDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
export const shortDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
export const timeOf = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');

/** Formats a value for display inside copy ({{eventDate}} → "14 June 2027"). */
export function displayValue(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (isIsoDate(v)) return shortDate(v);
  if (Array.isArray(v)) return '';
  return String(v);
}

/**
 * Replaces {{key}} placeholders with invitation values.
 * Returns '' when the text only consisted of placeholders that are all empty,
 * so callers can fall back to sensible defaults instead of showing " & ".
 */
export function interpolate(text: string | null | undefined, values: Record<string, unknown>): string {
  if (!text) return '';
  let found = 0;
  let filled = 0;
  const out = text.replace(/\{\{\s*([a-zA-Z][\w]*)\s*\}\}/g, (_, key: string) => {
    found++;
    const v = displayValue(values[key]);
    if (v) filled++;
    return v;
  });
  if (found > 0 && filled === 0) return '';
  return out.replace(/\s{2,}/g, ' ').replace(/^\s*[&·,-]\s*|\s*[&·,-]\s*$/g, '').trim();
}

export const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');

export const monogram = (values: Record<string, unknown>) => {
  const names = [values.brideName, values.groomName, values.partnerOne, values.partnerTwo].map(str).filter(Boolean);
  if (names.length >= 2) return `${names[0][0]}${names[1][0]}`.toUpperCase();
  const base = str(values.celebrantName) || str(values.companyName) || str(values.hostNames) || str(values.title) || '♥';
  return base.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || base[0];
};

/** A downloadable .ics calendar entry. */
export function icsFor(title: string, start: string, end?: string | null, location?: string) {
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const s = new Date(start);
  const e = end ? new Date(end) : new Date(s.getTime() + 3 * 3600_000);
  const esc = (t: string) => t.replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InviteAura//Invitation//EN', 'BEGIN:VEVENT',
    `UID:${s.getTime()}@inviteaura`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(s)}`, `DTEND:${fmt(e)}`,
    `SUMMARY:${esc(title)}`, ...(location ? [`LOCATION:${esc(location)}`] : []), 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

export const mapsSearchUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
export const mapsEmbedUrl = (q: string) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;
