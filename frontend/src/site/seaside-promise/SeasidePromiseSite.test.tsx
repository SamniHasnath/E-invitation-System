import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from '../SiteRenderer';
import { DEFAULT_THEME, type SitePayload } from '../types';
import { makePayload } from '../../test/sitePayload';
import { parseWhen, splitDetails, splitVenue } from '../shared/eventText';

const sec = (id: string, type: string, title: string | null = null, subtitle: string | null = null, body: string | null = null) =>
  ({ id, type, title, subtitle, body, config: {}, style: {} });

const seaside = (over: Partial<SitePayload> = {}, values: Record<string, unknown> = {}): SitePayload =>
  makePayload({
    template: { id: 't-sea', name: 'Seaside Promise', style: 'Luxury 3D Beach Wedding', category: { slug: 'wedding', name: 'Wedding' } },
    theme: { ...DEFAULT_THEME, preset: 'seaside-promise', primary: '#0E4A55', accent: '#D4AF6A', background: '#FBF7F0', opening: 'envelope', animation: 'none' },
    sections: [
      sec('open', 'OPENING', '{{brideName}} & {{groomName}}', 'You are invited'),
      sec('hero', 'HERO', '{{brideName}} & {{groomName}}', 'are getting married'),
      sec('intro', 'INTRO', 'An invitation', 'With love'),
      sec('story', 'STORY', 'Our story'),
      sec('events', 'SCHEDULE', 'Wedding events'),
      sec('info', 'DRESS_CODE', 'Guest information'),
      sec('venue', 'LOCATION', 'The venue'),
      sec('count', 'COUNTDOWN', 'Until we say yes'),
      sec('rsvp', 'RSVP', 'Will you join us?'),
      sec('faq', 'FAQ'),
      sec('foot', 'FOOTER', 'With love', null, '{{closingMessage}}'),
    ],
    values: {
      brideName: 'Nila', groomName: 'Arjun', brideParents: 'Mr. & Mrs. Perera', groomParents: 'Mr. & Mrs. Silva',
      message: 'Join us by the sea.', story: 'We met at sunset. Then we never stopped talking.',
      milestones: [{ time: 'June 2019', title: 'First hello', description: 'A walk on the beach.' }],
      eventDate: new Date(Date.now() + 30 * 864e5).toISOString(),
      venue: 'Bentota Beach Pavilion', venueAddress: 'Galle Road, Bentota',
      events: [{ title: 'Walima Reception', time: 'Sat 12 Jun 2027 · 7:30 PM – 10:30 PM', subtitle: 'Ocean Terrace — Galle Road, Bentota', description: 'Dinner by lantern light.\nDress: Elegant evening wear' }],
      dressCode: 'Beach formal', foodNote: 'All food is halal.',
      faqs: [{ title: 'Is it outdoors?', description: 'Yes, on the beach.' }],
      closingMessage: 'See you by the sea.', contactName: 'Nadia', contactPhone: '+94 77 123 4567',
      ...values,
    },
    ...over,
  });

describe('Seaside Promise design (theme preset "seaside-promise")', () => {
  it('opens from the envelope, then shows the customer’s own data in every section', async () => {
    const { container } = render(<SiteRenderer payload={seaside()} />);
    expect(container.querySelector('[data-preset="seaside-promise"]')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Open Invitation' }));
    expect(screen.queryByRole('button', { name: 'Open Invitation' })).toBeNull();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Nila.*&.*Arjun/);
    expect(screen.getAllByRole('timer').length).toBeGreaterThan(0);
    expect(screen.getByText('Mr. & Mrs. Perera')).toBeInTheDocument();
    expect(screen.getByText('Join us by the sea.')).toBeInTheDocument();
    expect(screen.getByText('First hello')).toBeInTheDocument();
    const events = container.querySelector('[data-sp="EVENTS"]') as HTMLElement;
    expect(within(events).getByRole('heading', { name: 'Walima Reception' })).toBeInTheDocument();
    expect(within(events).getByText('Ocean Terrace')).toBeInTheDocument();
    expect(within(events).getByText('Elegant evening wear')).toBeInTheDocument();
    expect(screen.getByText('All food is halal.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get directions/ })).toHaveAttribute('href', expect.stringContaining('Bentota'));
    expect(screen.getByTitle(/Map of Bentota Beach Pavilion/)).toBeInTheDocument();
    expect(screen.getByText('Is it outdoors?')).toBeInTheDocument();
    expect(screen.getByText('See you by the sea.')).toBeInTheDocument();
  });

  it('falls back to the painted beach when WebGL is unavailable (jsdom), never blocking content', () => {
    const { container } = render(<SiteRenderer payload={seaside()} showOpening={false} />);
    expect(container.querySelector('.sp-css-beach')).not.toBeNull();
    expect(container.querySelector('canvas')).toBeNull();
  });

  it('submits an open RSVP through the platform RSVP API on the live site', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    render(<SiteRenderer payload={seaside()} onRsvp={onRsvp} showOpening={false} />);
    await userEvent.type(screen.getByLabelText('Guest name'), 'Hashim Family');
    await userEvent.type(screen.getByLabelText('Email'), 'hashim@example.com');
    await userEvent.click(screen.getByRole('radio', { name: 'Joyfully accepts' }));
    await userEvent.selectOptions(screen.getByLabelText(/Number of guests/), '3');
    await userEvent.type(screen.getByLabelText(/Message to Nila & Arjun/), 'Congratulations!');
    await userEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED', name: 'Hashim Family', email: 'hashim@example.com', attendingCount: 3, message: 'Congratulations!' }));
    expect(await screen.findByText(/Your reply has been saved/)).toBeInTheDocument();
  });

  it('a personal guest link answers for that guest without asking for a name', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    const payload = seaside({ guestToken: 'tok-123', guest: { name: 'Uncle Rafi', partySize: 2, rsvpStatus: 'PENDING', attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null } });
    render(<SiteRenderer payload={payload} onRsvp={onRsvp} showOpening={false} />);
    expect(screen.getByText('Dear Uncle Rafi,')).toBeInTheDocument();
    expect(screen.queryByLabelText('Guest name')).toBeNull();
    await userEvent.click(screen.getByRole('radio', { name: 'Regretfully declines' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'DECLINED', guestToken: 'tok-123' }));
  });

  it('template previews never save an RSVP', async () => {
    const onRsvp = vi.fn();
    render(<SiteRenderer payload={seaside({ mode: 'template' })} onRsvp={onRsvp} embedded showOpening={false} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Joyfully accepts' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    expect(onRsvp).not.toHaveBeenCalled();
    expect(await screen.findByText(/Preview only/)).toBeInTheDocument();
  });

  it('hides sections whose content the customer left empty', () => {
    const { container } = render(<SiteRenderer payload={seaside({}, { story: '', milestones: [], faqs: [] })} showOpening={false} />);
    expect(container.querySelector('[data-sp="STORY"]')).toBeNull();
    expect(container.querySelector('[data-sp="FAQ"]')).toBeNull();
  });
});

describe('event text helpers', () => {
  it('reads dates, times, venues and labelled detail lines', () => {
    const w = parseWhen('Sat 12 Jun 2027 · 7:30 PM – 10:30 PM');
    expect(w.badge).toMatchObject({ day: '12', month: 'Jun', weekday: 'Saturday' });
    expect(w.timeLine).toBe('7:30 PM – 10:30 PM');
    expect(w.start?.getHours()).toBe(19);
    expect(w.end?.getHours()).toBe(22);
    expect(parseWhen('Evening, time to be confirmed').badge).toBeNull();
    expect(splitVenue('Ocean Terrace — Galle Road, Bentota')).toEqual({ venue: 'Ocean Terrace', address: 'Galle Road, Bentota' });
    expect(splitDetails('Dinner.\nDress: Formal')).toEqual({ lead: 'Dinner.', extra: ['Dress: Formal'] });
  });
});
