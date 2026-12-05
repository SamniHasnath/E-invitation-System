/**
 * Turns the platform SitePayload into the content shape the Muslim Engagement design
 * renders (the same shape as the original preview's data object), with the preview's
 * Zahra & Rayyan wording as fallbacks so an empty field never leaves a hole.
 */
import { createContext, useContext } from 'react';
import { assetUrl } from '../../services/api/domain';
import { googleCalendarUrl, parseWhen } from '../shared/eventText';
import { interpolate, mapsSearchUrl, str } from '../theme';
import type { ListItem, SitePayload, SiteSection } from '../types';
import type { IconName } from './ornaments';
import heroArch from './assets/heroArch.webp';
import garland from './assets/garland.webp';
import lanternLeft from './assets/lanternLeft.webp';
import lanternRight from './assets/lanternRight.webp';
import roses from './assets/roses.webp';
import couple from './assets/couple.webp';
import lace from './assets/lace.webp';

export const IMG = { heroArch, garland, lanternLeft, lanternRight, roses, couple, lace };

type Values = Record<string, unknown>;

export interface MeEvent {
  icon: IconName;
  title: string;
  titleAr: string;
  when: string;
  venue: string;
  text: string;
  details: string[];
  mapUrl: string;
  calendarUrl: string | null;
  start: Date | null;
  end: Date | null;
}

export interface MeData {
  guestName: string;
  bride: { name: string; nameAr: string; parents: string; relation: string };
  groom: { name: string; nameAr: string; parents: string; relation: string };
  title: string;
  titleAr: string;
  bismillah: string;
  blessing: string;
  greeting: string;
  inviteLine: string;
  verseAr: string;
  verseEn: string;
  verseRef: string;
  date: Date | null;
  dateShort: string;
  dateLong: string;
  dateParts: { weekday: string; day: string; month: string; year: string; time: string };
  venueShort: string;
  location: string;
  heroHosts: string;
  heroEvent: string;
  tagline: string;
  events: MeEvent[];
  story: string;
  hashtag: string;
  coupleImage: string;
  gallery: { src: string; caption: string }[];
  beforeYouArrive: { icon: IconName; title: string; text: string; map: boolean }[];
  rsvpDeadline: string;
  mapUrl: string;
  closingAr: string;
  closing: string;
  musicSrc: string;
}

const list = (v: unknown): ListItem[] => (Array.isArray(v) ? v.filter((x): x is ListItem => !!x && typeof x === 'object') : []);
const or = (v: unknown, fallback: string) => str(v).trim() || fallback;

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

const EVENT_ICONS: IconName[] = ['quran', 'rings', 'feast'];
function eventIcon(title: string, i: number): IconName {
  if (/qur|dua|recit|bayan|khutb|prayer/i.test(title)) return 'quran';
  if (/ring|engag|khitb|nichay|proposal|promise/i.test(title)) return 'rings';
  if (/dinner|lunch|feast|food|tea|walima|breakfast|supper/i.test(title)) return 'feast';
  return EVENT_ICONS[i % EVENT_ICONS.length];
}

const NOTE_ICONS: IconName[] = ['dress', 'pin', 'home', 'gift'];
function noteIcon(text: string, i: number): IconName {
  if (/dress|attire|wear|abaya|outfit/i.test(text)) return 'dress';
  if (/venue|map|direction|parking|meet us|location|address|getting there/i.test(text)) return 'pin';
  if (/stay|home|travel|accommodat|hotel/i.test(text)) return 'home';
  if (/gift|present/i.test(text)) return 'gift';
  return NOTE_ICONS[i % NOTE_ICONS.length];
}

/** "Quran & Dua | تلاوة ودعاء" → ['Quran & Dua', 'تلاوة ودعاء']. */
const splitBilingual = (t: string) => {
  const [en = '', ...ar] = t.split('|');
  return [en.trim(), ar.join('|').trim()] as const;
};

export function coupleOf(values: Values, heroTitle?: string | null) {
  let bride = str(values.brideName).trim();
  let groom = str(values.groomName).trim();
  if (!bride || !groom) {
    const parts = (interpolate(heroTitle, values) || str(values.hostNames)).split(/\s+&\s+/);
    bride ||= parts[0]?.trim() ?? '';
    groom ||= parts[1]?.trim() ?? '';
  }
  return { bride: bride || 'Zahra', groom: groom || 'Rayyan' };
}

export function buildData(payload: SitePayload, section: (type: string) => SiteSection | undefined): MeData {
  const v = payload.values;
  const hero = section('HERO');
  const { bride, groom } = coupleOf(v, hero?.title);
  const iso = str(v.eventDate);
  const date = iso && !Number.isNaN(new Date(iso).getTime()) ? new Date(iso) : null;
  const fmt = (o: Intl.DateTimeFormatOptions) => (date ? date.toLocaleString('en-GB', o) : '');
  const location = or(v.location, 'Colombo, Sri Lanka');
  const venue = or(v.venue, 'The Grand Crescent Hall');
  const mainMapUrl = str(v.mapUrl).trim() || mapsSearchUrl([venue, str(v.venueAddress).trim() || location].filter(Boolean).join(', '));
  const title = or(v.eventTitle, 'Engagement');
  const pairTitle = `${bride} & ${groom}`;

  const events: MeEvent[] = list(v.events).map((item, i) => {
    const [en, ar] = splitBilingual(str(item.title));
    const when = str(item.time).trim();
    const parsed = parseWhen(when);
    const [lead = '', ...details] = str(item.description).split('\n').map((l) => l.replace(/^[-•·*]\s*/, '').trim()).filter(Boolean);
    const place = str(item.subtitle).trim();
    const where = [place, location].filter(Boolean).join(', ');
    return {
      icon: eventIcon(en, i),
      title: en || `Event ${i + 1}`,
      titleAr: ar,
      when,
      venue: place,
      text: lead,
      details,
      mapUrl: place ? mapsSearchUrl(where) : mainMapUrl,
      calendarUrl: parsed.start ? googleCalendarUrl(`${en} — ${pairTitle}`, parsed.start, parsed.end, where, '') : null,
      start: parsed.start,
      end: parsed.end,
    };
  });

  const gallery = list(v.moments)
    .map((m) => ({ src: (str(m.image) && assetUrl(str(m.image))) || '', caption: str(m.title).trim() }))
    .filter((m) => m.src || m.caption);

  const notes = list(v.notes).map((n, i) => {
    const t = str(n.title).trim();
    const text = str(n.description).trim();
    const icon = noteIcon(`${t} ${text}`, i);
    return { icon, title: t, text, map: icon === 'pin' };
  });

  const deadlineIso = payload.rsvp.deadline || str(v.rsvpDeadline);
  const deadline = deadlineIso && !Number.isNaN(new Date(deadlineIso).getTime())
    ? new Date(deadlineIso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const guestName = payload.guest?.name || (payload.mode === 'template' ? 'Mr. & Mrs. Fazil' : or(v.guestGreetingName, 'Dear Family & Friends'));
  const coupleImage = (str(v.coupleImage) && assetUrl(str(v.coupleImage))) || IMG.couple;

  return {
    guestName,
    bride: { name: bride, nameAr: str(v.brideNameArabic).trim(), parents: str(v.brideParents).trim(), relation: or(v.brideRelation, 'D/O') },
    groom: { name: groom, nameAr: str(v.groomNameArabic).trim(), parents: str(v.groomParents).trim(), relation: or(v.groomRelation, 'S/O') },
    title,
    titleAr: or(v.eventTitleArabic, 'الخطوبة'),
    bismillah: or(v.bismillah, 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'),
    blessing: or(v.blessing, 'In the name of Allah, the Most Gracious, the Most Merciful'),
    greeting: or(v.greeting, 'Assalamu Alaikum'),
    inviteLine: or(v.message, 'With the blessings of Allah and our elders, we joyfully request the honour of your presence at the engagement of'),
    verseAr: str(v.verseArabic).trim(),
    verseEn: str(v.verseText).trim(),
    verseRef: str(v.verseRef).trim(),
    date,
    dateShort: date ? `${ordinal(date.getDate())} ${fmt({ month: 'short' })} ${date.getFullYear()}` : '',
    dateLong: fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^(\w+) /, '$1, '),
    dateParts: {
      weekday: fmt({ weekday: 'long' }),
      day: date ? String(date.getDate()) : '',
      month: fmt({ month: 'long' }),
      year: date ? String(date.getFullYear()) : '',
      time: date ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
    },
    venueShort: venue,
    location,
    heroHosts: interpolate(hero?.subtitle, v) || 'Together with their families',
    heroEvent: or(v.heroLine, 'are getting engaged'),
    tagline: or(v.tagline, 'A little attar, a little laughter, a lifetime of barakah'),
    events,
    story: str(v.story).trim(),
    hashtag: str(v.hashtag).trim(),
    coupleImage,
    gallery,
    beforeYouArrive: notes,
    rsvpDeadline: deadline,
    mapUrl: mainMapUrl,
    closingAr: or(v.closingArabic, 'بَارَكَ اللَّهُ لَكُمَا'),
    closing: or(v.closingMessage, 'Barakallahu lakuma — may Allah bless you both'),
    musicSrc: (str(v.musicUrl).trim() && assetUrl(str(v.musicUrl).trim())) || '',
  };
}

/** Builds a single-event .ics file and downloads it (Apple / iCal button). */
export function downloadIcs(title: string, start: Date, end: Date | null, location: string) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//InviteAura//Invitation//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@inviteaura`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end ?? new Date(start.getTime() + 2 * 3600000))}`, `SUMMARY:${title}`, `LOCATION:${location}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'engagement.ics';
  a.click();
}

export interface MeCtx {
  d: MeData;
  payload: SitePayload;
  section: (type: string) => SiteSection | undefined;
  embedded: boolean;
  /** Scrolls the page (or the preview frame) to an element id. */
  scrollToId: (id: string) => void;
}
export const MeContext = createContext<MeCtx | null>(null);
export const useMe = () => {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error('useMe must be used inside <MuslimEngagementSite>');
  return ctx;
};
