/**
 * Content of the Nikkah Bloom design, read from the SitePayload. Field keys are a
 * superset of the standard wedding kit (brideName, groomName, message, story, eventDate,
 * venue, schedule, gallery, dressCode, giftInfo, contact…), so websites created from the
 * earlier Elegant Bloom design keep all their content.
 */
import { createContext, useContext } from 'react';
import { assetUrl } from '../../services/api/domain';
import { interpolate, mapsSearchUrl, str } from '../theme';
import type { ListItem, SitePayload, SiteSection } from '../types';

type Values = Record<string, unknown>;

export const list = (v: unknown): ListItem[] => (Array.isArray(v) ? v.filter((x): x is ListItem => !!x && typeof x === 'object') : []);
const images = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && !!x).map((x) => assetUrl(x) || '').filter(Boolean);
const or = (v: unknown, fallback: string) => str(v).trim() || fallback;
const validDate = (v: unknown) => {
  const s = str(v);
  const d = s ? new Date(s) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

export function couple(values: Values, heroTitle?: string | null) {
  let bride = str(values.brideName).trim();
  let groom = str(values.groomName).trim();
  if (!bride || !groom) {
    const parts = (interpolate(heroTitle, values) || str(values.hostNames)).split(/\s+&\s+/);
    bride ||= parts[0]?.trim() ?? '';
    groom ||= parts[1]?.trim() ?? '';
  }
  return { bride: bride || 'Sara', groom: groom || 'Hamza' };
}

export function buildData(payload: SitePayload) {
  const v = payload.values;
  const hero = payload.sections.find((s) => s.type === 'HERO');
  const { bride, groom } = couple(v, hero?.title);
  const date = validDate(v.eventDate);
  const end = validDate(v.endDate);
  const venue = or(v.venue, 'Al-Noor Banquet Hall');
  const address = str(v.venueAddress).trim();
  const where = [venue, address].filter(Boolean).join(', ');
  return {
    bride, groom,
    pair: `${bride} & ${groom}`,
    initials: `${bride[0] ?? ''}${groom[0] ?? ''}`.toUpperCase(),
    bismillah: or(v.bismillah, 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'),
    blessing: or(v.blessing, 'With the blessings of Allah and the love of our families, we cordially invite you to the'),
    ceremonyTitle: or(v.ceremonyTitle, 'Nikkah'),
    ceremonyOf: or(v.ceremonySubtitle, 'Ceremony of'),
    tagline: or(v.tagline, 'Two hearts, one faith, one beautiful journey.'),
    presenceNote: or(v.presenceNote, 'Your presence will make this special occasion even more meaningful.'),
    families: or(v.familiesSignoff, `${bride} & ${groom}'s Families`),
    plaque: or(v.plaqueText, 'A day of prayers, a lifetime of togetherness'),
    timeNote: or(v.timeNote, 'Onwards'),
    message: str(v.message).trim(),
    verseArabic: or(v.verseArabic, 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً'),
    verseText: or(v.verseText, 'And among His signs is that He created for you spouses from among yourselves, that you may find tranquillity in them; and He placed between you affection and mercy.'),
    verseRef: or(v.verseRef, 'Surah Ar-Rum 30:21'),
    story: str(v.story).trim(),
    storyImage: (str(v.storyImage) && assetUrl(str(v.storyImage))) || '',
    coverImage: (str(v.coverImage) && assetUrl(str(v.coverImage))) || '',
    hashtag: str(v.hashtag).trim(),
    date, end,
    weekday: date ? date.toLocaleDateString('en-GB', { weekday: 'long' }) : '',
    dayMonthYear: date ? date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
    time: date ? date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
    endTime: end ? end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
    venue, address, where,
    mapUrl: str(v.mapUrl).trim() || mapsSearchUrl(where),
    schedule: list(v.schedule).filter((i) => str(i.title) || str(i.time)),
    gallery: images(v.gallery),
    dressCode: str(v.dressCode).trim(),
    dressCodeNote: str(v.dressCodeNote).trim(),
    giftInfo: str(v.giftInfo).trim(),
    contactName: str(v.contactName).trim(),
    contactPhone: str(v.contactPhone).trim(),
    contactEmail: str(v.contactEmail).trim(),
  };
}

export type NbData = ReturnType<typeof buildData>;

export interface NbCtx {
  d: NbData;
  payload: SitePayload;
  values: Values;
  embedded: boolean;
  calm: boolean;
  rose: string;
}
export const NbContext = createContext<NbCtx | null>(null);
export const useNb = () => {
  const ctx = useContext(NbContext);
  if (!ctx) throw new Error('useNb must be used inside <NikkahBloomSite>');
  return ctx;
};

/** Section copy with {{placeholders}} filled, or a fallback. */
export const copy = (section: SiteSection, key: 'title' | 'subtitle' | 'body', values: Values, fallback = '') => interpolate(section[key], values) || fallback;

/** The real Nikkah scene photo (curtains, lanterns, roses, Quran table) behind the live card. */
export const NB_SCENE_PHOTO = `${import.meta.env.BASE_URL}templates/nikkah-bloom-scene.jpg`;
