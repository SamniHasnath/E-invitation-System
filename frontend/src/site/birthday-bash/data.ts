/**
 * Content of the Birthday Bash design, read from the SitePayload. Field keys are a superset
 * of the plain birthday kit (celebrantName, age, message, venue, schedule, gallery, dressCode,
 * giftInfo, contact…), so birthday websites keep their content when moved onto this design.
 */
import { createContext, useContext } from 'react';
import { assetUrl } from '../../services/api/domain';
import { interpolate, mapsSearchUrl, str } from '../theme';
import type { SitePayload, SiteSection, SiteTheme } from '../types';

type Values = Record<string, unknown>;

/** Three looks from one design, chosen by the template's palette and type. */
export type Mood = 'pastel' | 'neon' | 'golden';
const SERIF = new Set(['Playfair Display', 'Cormorant Garamond', 'Cinzel', 'DM Serif Display', 'Bodoni Moda']);
export const moodOf = (t: SiteTheme): Mood => (t.darkMode ? 'neon' : SERIF.has(t.headingFont) ? 'golden' : 'pastel');

const list = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is Record<string, unknown> => !!x && typeof x === 'object');
const images = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && !!x).map((x) => assetUrl(x) || '').filter(Boolean);

export const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

/** Guest name shown on the envelope: the real guest on a personal link, a sample name in previews. */
export function greetingName(payload: SitePayload) {
  if (payload.guest?.name) return payload.guest.name.split(/\s+/)[0];
  return payload.mode === 'live' ? '' : str(payload.values.previewGuestName) || 'Sanduni';
}

export function buildData(payload: SitePayload) {
  const v = payload.values;
  const name = str(v.celebrantName).trim() || str(v.hostNames).trim() || 'Birthday star';
  const rawAge = Number(v.age);
  const age = Number.isFinite(rawAge) && rawAge > 0 ? Math.min(Math.round(rawAge), 100) : 0;
  const date = str(v.eventDate);
  const start = date && !Number.isNaN(new Date(date).getTime()) ? new Date(date) : null;
  const endRaw = str(v.endDate);
  const end = endRaw && !Number.isNaN(new Date(endRaw).getTime()) ? new Date(endRaw) : null;
  const venue = str(v.venue).trim();
  const address = str(v.venueAddress).trim();
  const mapUrl = str(v.mapUrl).trim() || (venue || address ? mapsSearchUrl([venue, address].filter(Boolean).join(', ')) : '');
  return {
    name,
    first: name.split(/\s+/)[0],
    age,
    ageWord: age ? ordinal(age) : '',
    theme: str(v.partyTheme).trim(),
    message: str(v.message).trim(),
    hosts: str(v.hostNames).trim(),
    letter: str(v.letter).trim(),
    start,
    end,
    weekday: start ? start.toLocaleDateString('en-GB', { weekday: 'long' }) : '',
    dateLong: start ? start.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
    time: start ? start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
    endTime: end ? end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
    venue,
    address,
    mapUrl,
    dressCode: str(v.dressCode).trim(),
    dressNote: str(v.dressCodeNote).trim(),
    schedule: list(v.schedule).map((s) => ({ time: str(s.time).trim(), title: str(s.title).trim(), text: str(s.description).trim() })).filter((s) => s.title || s.time),
    gallery: images(v.gallery),
    cover: (str(v.coverImage) && assetUrl(str(v.coverImage))) || '',
    songTitle: str(v.songTitle).trim() || 'Happy Birthday',
    songArtist: str(v.songArtist).trim(),
    songUrl: str(v.songUrl).trim(),
    wishes: list(v.wishes).map((w) => ({ name: str(w.title).trim(), text: str(w.description).trim() })).filter((w) => w.text),
    gifts: str(v.giftInfo).trim(),
    contactName: str(v.contactName).trim(),
    contactPhone: str(v.contactPhone).trim(),
    contactEmail: str(v.contactEmail).trim(),
    rsvpDetails: list(v.rsvpDetails).map((item) => ({ title: str(item.title).trim(), text: str(item.description).trim() })).filter((item) => item.title || item.text),
  };
}

export type BbData = ReturnType<typeof buildData>;

export interface BbCtx {
  d: BbData;
  payload: SitePayload;
  values: Values;
  mood: Mood;
  calm: boolean;
  embedded: boolean;
  colors: { primary: string; accent: string };
}
export const BbContext = createContext<BbCtx | null>(null);
export const useBb = () => {
  const ctx = useContext(BbContext);
  if (!ctx) throw new Error('useBb must be used inside <BirthdayBashSite>');
  return ctx;
};

/** Section copy with {{placeholders}} filled, or a fallback. */
export const copy = (section: SiteSection, key: 'title' | 'subtitle' | 'body', values: Values, fallback = '') =>
  interpolate(section[key], values).trim() || fallback;
