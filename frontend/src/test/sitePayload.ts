import type { SitePayload } from '../site/types';
import { DEFAULT_THEME } from '../site/types';

/** A realistic render payload, as returned by GET /public/invites/:slug. */
export const makePayload = (over: Partial<SitePayload> = {}): SitePayload => ({
  mode: 'live',
  slug: 'ayesha-imran',
  template: { id: 't1', name: 'Elegant Bloom', style: 'Floral Wedding', category: { slug: 'wedding', name: 'Wedding' } },
  theme: { ...DEFAULT_THEME, opening: 'none', animation: 'none' },
  sections: [
    { id: 's-hero', type: 'HERO', title: '{{brideName}} & {{groomName}}', subtitle: 'are getting married', body: null, config: { showDate: true }, style: {} },
    { id: 's-count', type: 'COUNTDOWN', title: 'Counting down', subtitle: null, body: null, config: {}, style: {} },
    { id: 's-story', type: 'STORY', title: 'Our story', subtitle: null, body: null, config: {}, style: {} },
    { id: 's-sched', type: 'SCHEDULE', title: 'Wedding timeline', subtitle: null, body: null, config: {}, style: {} },
    { id: 's-gallery', type: 'GALLERY', title: 'Moments', subtitle: null, body: null, config: {}, style: {} },
    { id: 's-rsvp', type: 'RSVP', title: 'Will you join us?', subtitle: null, body: null, config: {}, style: {} },
    { id: 's-foot', type: 'FOOTER', title: null, subtitle: null, body: 'With love, {{brideName}} & {{groomName}}', config: {}, style: {} },
  ],
  fields: [],
  values: {
    brideName: 'Ayesha', groomName: 'Imran', venue: 'Grand Palace', eventDate: new Date(Date.now() + 40 * 864e5).toISOString(),
    schedule: [{ time: '4:00 PM', title: 'Ceremony' }, { time: '7:00 PM', title: 'Reception' }],
  },
  rsvp: { allowOpenRsvp: true, collectAttendingCount: true, collectDietary: true, collectMessage: true, allowUpdates: true, maxPartySize: 4, open: true, reason: null, deadline: null },
  guest: null,
  guestToken: null,
  ...over,
});
