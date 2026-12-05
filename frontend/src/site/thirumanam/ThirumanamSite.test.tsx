import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from '../SiteRenderer';
import { DEFAULT_THEME, type SiteGuest, type SitePayload } from '../types';
import { makePayload } from '../../test/sitePayload';

const sec = (id: string, type: string, title: string | null = null, subtitle: string | null = null) => ({ id, type, title, subtitle, body: null, config: {}, style: {} });
const guest = (over: Partial<SiteGuest> = {}): SiteGuest => ({
  name: 'Sanduni', partySize: 3, rsvpStatus: 'PENDING', attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null, tableNumber: '12', ...over,
});

const start = new Date(Date.now() + 30 * 864e5);
const tm = (over: Partial<SitePayload> = {}): SitePayload =>
  makePayload({
    template: { id: 't-tm', name: 'Thirumanam', style: 'Tamil Hindu Wedding', category: { slug: 'wedding', name: 'Wedding' } },
    theme: { ...DEFAULT_THEME, preset: 'thirumanam', opening: 'none', animation: 'none' },
    sections: [
      sec('open', 'OPENING', 'You are cordially invited to the wedding of', 'Tap to open'), sec('hero', 'HERO', '{{brideName}} & {{groomName}}'),
      sec('intro', 'INTRO', '{{blessing}}'), sec('events', 'EVENT_DETAILS', 'Wedding events'), sec('count', 'COUNTDOWN'),
      sec('gallery', 'GALLERY'), sec('rsvp', 'RSVP'), sec('foot', 'FOOTER'),
    ],
    values: {
      brideName: 'Priya', groomName: 'Karthik', brideParents: 'Mr. & Mrs. Sivakumar', groomParents: 'Mr. & Mrs. Rajendran',
      tamilTitle: 'திருமண அழைப்பிதழ்', blessing: 'With the blessings of the Almighty',
      eventDate: start.toISOString(), endDate: new Date(start.getTime() + 3600e3).toISOString(),
      venue: 'Sri Murugan Kovil', venueAddress: 'Temple Road, Jaffna',
      receptionVenue: 'Lotus Grand Hall', receptionWhen: 'Following the wedding ceremony',
    },
    rsvp: { allowOpenRsvp: false, collectAttendingCount: true, collectDietary: true, collectMessage: true, allowUpdates: true, maxPartySize: 6, open: true, reason: null, deadline: null },
    ...over,
  });

describe('Thirumanam design (theme preset "thirumanam")', () => {
  it('renders the temple-arch hero, families and both event cards', () => {
    const { container } = render(<SiteRenderer payload={tm()} />);
    expect(container.querySelector('[data-preset="thirumanam"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Priya & Karthik');
    expect(screen.getByText('திருமண அழைப்பிதழ்')).toBeInTheDocument();
    expect(screen.getByText('Daughter of Mr. & Mrs. Sivakumar')).toBeInTheDocument();
    expect(screen.getByText('Son of Mr. & Mrs. Rajendran')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Wedding Ceremony' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Wedding Lunch & Reception' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Open in Maps/ })).toHaveLength(2);
    expect(screen.getByRole('timer')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add to Calendar/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Share Invitation/ })).toBeInTheDocument();
  });

  it('greets the guest on the envelope and opens it', async () => {
    render(<SiteRenderer payload={tm({ theme: { ...DEFAULT_THEME, preset: 'thirumanam', opening: 'envelope', animation: 'none' }, guest: guest(), guestToken: 'tok' })} />);
    expect(screen.getByRole('dialog', { name: 'Invitation envelope' })).toHaveTextContent('Dear Sanduni,');
    await userEvent.click(screen.getByRole('button', { name: 'Open the invitation' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Invitation envelope' })).not.toBeInTheDocument());
  });

  it('lets only the invited guest reply, within their seats, and shows their table', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    render(<SiteRenderer payload={tm({ guest: guest(), guestToken: 'tok' })} onRsvp={onRsvp} />);
    expect(screen.getByText(/3 seats reserved for you/)).toBeInTheDocument();
    expect(screen.getByText(/Table 12/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /Joyfully accept/ }));
    const more = screen.getByRole('button', { name: 'One more' });
    await userEvent.click(more);
    await userEvent.click(more);
    expect(more).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Send my reply' }));
    await waitFor(() => expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED', guestToken: 'tok', attendingCount: 3 })));
  });

  it('asks guests without a personal link to use theirs', () => {
    render(<SiteRenderer payload={tm()} />);
    expect(screen.getByText(/RSVPs are personal for this wedding/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send my reply' })).not.toBeInTheDocument();
  });
});
