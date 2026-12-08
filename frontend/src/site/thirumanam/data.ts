/** Content of the Thirumanam (Tamil Hindu wedding) design, read from the SitePayload. */
import { createContext, useContext } from 'react';
import { assetUrl } from '../../services/api/domain';
import { interpolate, mapsSearchUrl, str } from '../theme';
import type { SitePayload, SiteSection } from '../types';

type Values = Record<string, unknown>;

const images = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && !!x).map((x) => assetUrl(x) || '').filter(Boolean);
const when = (v: unknown) => {
  const s = str(v);
  const d = s ? new Date(s) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};
const time = (d: Date | null) => (d ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');
const maps = (url: string, venue: string, address: string) => url || (venue || address ? mapsSearchUrl([venue, address].filter(Boolean).join(', ')) : '');

/** Guest name on the envelope: the real guest on a personal link, a sample name in previews. */
export function greetingName(payload: SitePayload) {
  if (payload.guest?.name) return payload.guest.name;
  return payload.mode === 'live' ? '' : 'Sanduni';
}

export function buildData(payload: SitePayload) {
  const v = payload.values;
  const bride = str(v.brideName).trim() || 'Bride';
  const groom = str(v.groomName).trim() || 'Groom';
  const start = when(v.eventDate);
  const end = when(v.endDate);
  const venue = str(v.venue).trim();
  const address = str(v.venueAddress).trim();
  const rVenue = str(v.receptionVenue).trim();
  const rAddress = str(v.receptionAddress).trim();
  return {
    bride, groom,
    pair: `${bride} & ${groom}`,
    initials: `${bride[0] ?? ''}${groom[0] ?? ''}`.toUpperCase(),
    brideParents: str(v.brideParents).trim(),
    groomParents: str(v.groomParents).trim(),
    brideProfession: str(v.brideProfession).trim(),
    groomProfession: str(v.groomProfession).trim(),
    bridePortrait: (str(v.bridePortrait) && assetUrl(str(v.bridePortrait))) || '',
    groomPortrait: (str(v.groomPortrait) && assetUrl(str(v.groomPortrait))) || '',
    tamilTitle: str(v.tamilTitle).trim(),
    blessing: str(v.blessing).trim() || 'With the blessings of the Almighty',
    message: str(v.message).trim() || 'Together with their families, we joyfully invite you to the wedding celebration of',
    presence: str(v.presenceNote).trim() || 'Your gracious presence and blessings are lovingly requested.',
    photo: (str(v.coverImage) && assetUrl(str(v.coverImage))) || '',
    start, end,
    weekday: start ? start.toLocaleDateString('en-GB', { weekday: 'long' }) : '',
    dateLong: start ? start.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '',
    muhurtham: start ? (end ? `${time(start)} – ${time(end)}` : time(start)) : '',
    venue, address,
    mapUrl: maps(str(v.mapUrl).trim(), venue, address),
    reception: rVenue || rAddress ? {
      title: str(v.receptionTitle).trim() || 'Wedding Lunch & Reception',
      when: str(v.receptionWhen).trim() || 'Following the wedding ceremony',
      venue: rVenue, address: rAddress,
      mapUrl: maps(str(v.receptionMapUrl).trim(), rVenue, rAddress),
    } : null,
    dressCode: str(v.dressCode).trim(),
    gallery: images(v.gallery),
    gifts: str(v.giftInfo).trim(),
    contactName: str(v.contactName).trim(),
    contactPhone: str(v.contactPhone).trim(),
    contactEmail: str(v.contactEmail).trim(),
  };
}

export type TmData = ReturnType<typeof buildData>;

export interface TmCtx {
  d: TmData;
  payload: SitePayload;
  values: Values;
  calm: boolean;
  embedded: boolean;
  colors: { primary: string; accent: string };
}
export const TmContext = createContext<TmCtx | null>(null);
export const useTm = () => {
  const ctx = useContext(TmContext);
  if (!ctx) throw new Error('useTm must be used inside <ThirumanamSite>');
  return ctx;
};

export const copy = (section: SiteSection, key: 'title' | 'subtitle' | 'body', values: Values, fallback = '') =>
  interpolate(section[key], values).trim() || fallback;
