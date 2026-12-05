/**
 * Helpers for the free-text "events" list used by the full-page designs (Nikah, Seaside Promise).
 * Each list item is: title, time (“Sun 14 Feb 2027 · 10:00 AM – 11:30 AM”),
 * subtitle (“Venue — address”) and description (first line = details; extra lines like
 * “Dress: …”, “Seating: …”, “Prayer: …”).
 */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export interface ParsedWhen {
  /** The time part after “·”, or the whole text when there is no “·”. */
  timeLine: string;
  badge: { day: string; month: string; weekday: string } | null;
  start: Date | null;
  end: Date | null;
}

/** Reads “Sun 14 Feb 2027 · 10:00 AM – 11:30 AM” into a date badge, a time line and calendar dates. */
export function parseWhen(text: string): ParsedWhen {
  const m = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/);
  const mi = m ? MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) : -1;
  const times = [...text.matchAll(/(\d{1,2})(?::(\d{2}))?\s*([AaPp])\.?\s*[Mm]\.?/g)];
  const timeLine = text.includes('·') ? text.split('·').slice(1).join('·').trim() : text;
  if (!m || mi < 0) return { timeLine: text, badge: null, start: null, end: null };
  const at = (t?: RegExpMatchArray) => {
    if (!t) return null;
    const h = (Number(t[1]) % 12) + (/p/i.test(t[3]) ? 12 : 0);
    return new Date(Number(m[3]), mi, Number(m[1]), h, Number(t[2] ?? 0));
  };
  const start = at(times[0]) ?? new Date(Number(m[3]), mi, Number(m[1]), 12);
  return {
    timeLine,
    badge: { day: m[1].padStart(2, '0'), month: m[2].slice(0, 1).toUpperCase() + m[2].slice(1, 3).toLowerCase(), weekday: start.toLocaleDateString('en-GB', { weekday: 'long' }) },
    start,
    end: at(times[1]),
  };
}

/** “Venue — address” → ['Venue', 'address']. */
export function splitVenue(text: string): { venue: string; address: string } {
  const [venue = '', ...addr] = text.split(/\s+[—–|]\s+/);
  return { venue: venue.trim(), address: addr.join(', ').trim() };
}

/** First line is the description; the rest are labelled detail lines. */
export function splitDetails(text: string): { lead: string; extra: string[] } {
  const [lead = '', ...extra] = text.split('\n').map((l) => l.trim()).filter(Boolean);
  return { lead, extra };
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleCalendarUrl(title: string, start: Date, end: Date | null, location: string, details: string) {
  const e = end ?? new Date(start.getTime() + 2 * 3600000);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(e)}`, details, location }).toString()}`;
}
