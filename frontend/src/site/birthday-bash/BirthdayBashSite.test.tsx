import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from '../SiteRenderer';
import { DEFAULT_THEME, type SitePayload, type SiteGuest } from '../types';
import { makePayload } from '../../test/sitePayload';

const sec = (id: string, type: string, title: string | null = null, subtitle: string | null = null) => ({ id, type, title, subtitle, body: null, config: {}, style: {} });

const guest = (over: Partial<SiteGuest> = {}): SiteGuest => ({
  name: 'Sanduni Perera', partySize: 2, rsvpStatus: 'PENDING', attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null, tableNumber: '7', ...over,
});

const bash = (over: Partial<SitePayload> = {}): SitePayload =>
  makePayload({
    template: { id: 't-bb', name: 'Midnight Neon', style: '21st Birthday', category: { slug: 'birthday', name: 'Birthday' } },
    theme: { ...DEFAULT_THEME, preset: 'birthday-bash', darkMode: true, opening: 'none', animation: 'none' },
    sections: [
      sec('open', 'OPENING', 'You’re invited', 'Tap the envelope to open'), sec('hero', 'HERO', '{{celebrantName}}'), sec('letter', 'INTRO', 'A note from {{hostNames}}'),
      sec('count', 'COUNTDOWN'), sec('details', 'EVENT_DETAILS'), sec('plan', 'SCHEDULE'), sec('gallery', 'GALLERY'),
      sec('music', 'MUSIC'), sec('wishes', 'WISHES'), sec('rsvp', 'RSVP', 'Will you be there?'), sec('foot', 'FOOTER'),
    ],
    values: {
      celebrantName: 'Kavya', age: 21, hostNames: 'Amma & Thaththa', letter: 'Come dance with us!',
      eventDate: new Date(Date.now() + 20 * 864e5).toISOString(), venue: 'Skyline Rooftop', venueAddress: 'Marine Drive, Colombo', dressCode: 'Dress to shine',
      schedule: [{ time: '7:00 PM', title: 'Doors open' }], songTitle: 'Birthday Anthem',
      wishes: [{ title: 'Nethmi', description: 'Happiest birthday!' }],
    },
    rsvp: { allowOpenRsvp: false, collectAttendingCount: true, collectDietary: true, collectMessage: true, allowUpdates: true, maxPartySize: 6, open: true, reason: null, deadline: null },
    ...over,
  });

describe('Birthday Bash design (theme preset "birthday-bash")', () => {
  it('renders the cake, 3D age and every section from the payload', () => {
    const { container } = render(<SiteRenderer payload={bash()} />);
    expect(container.querySelector('[data-preset="birthday-bash"][data-mood="neon"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Kavya');
    expect(screen.getByRole('img', { name: 'Turning 21' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Hold to blow out all 21 candles/ })).toBeInTheDocument();
    expect(screen.getByText('A note from Amma & Thaththa')).toBeInTheDocument();
    expect(screen.getByText('Come dance with us!')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toBeInTheDocument();
    expect(screen.getAllByText('Skyline Rooftop').length).toBeGreaterThan(0);
    expect(screen.getByText('Dress to shine')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open in Maps/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add to calendar/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Doors open' })).toBeInTheDocument();
    expect(screen.getByText('Birthday Anthem')).toBeInTheDocument();
    expect(screen.getByText('“Happiest birthday!”')).toBeInTheDocument();
  });

  it('greets the guest by name on the envelope, then opens it', async () => {
    const p = bash({ theme: { ...DEFAULT_THEME, preset: 'birthday-bash', opening: 'envelope', animation: 'none' }, guest: guest(), guestToken: 'tok' });
    render(<SiteRenderer payload={p} />);
    const envelope = screen.getByRole('button', { name: 'Open the invitation' });
    expect(envelope).toHaveTextContent('Dear Sanduni,');
    await userEvent.click(envelope);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Invitation envelope' })).not.toBeInTheDocument());
  });

  it('lets only that guest reply, capped at their seats, and shows their table', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    render(<SiteRenderer payload={bash({ guest: guest(), guestToken: 'tok' })} onRsvp={onRsvp} />);
    expect(screen.getByText('Dear Sanduni Perera,')).toBeInTheDocument();
    expect(screen.getByText(/2 seats reserved for you/)).toBeInTheDocument();
    expect(screen.getByText(/Table 7/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /I’ll be there/ }));
    const more = screen.getByRole('button', { name: 'One more' });
    await userEvent.click(more);
    expect(more).toBeDisabled(); // 2 is the cap
    await userEvent.type(screen.getByLabelText(/A birthday wish for Kavya/), 'Have the best day!');
    await userEvent.click(screen.getByRole('button', { name: 'Send my RSVP' }));
    await waitFor(() => expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED', guestToken: 'tok', attendingCount: 2, message: 'Have the best day!' })));
    expect(screen.queryByLabelText('Your name')).not.toBeInTheDocument();
  });

  it('shows an earlier answer and lets the guest change it', async () => {
    render(<SiteRenderer payload={bash({ guest: guest({ rsvpStatus: 'ACCEPTED', attendingCount: 1, respondedAt: new Date().toISOString(), rsvpMessage: 'See you there!' }), guestToken: 'tok' })} />);
    expect(screen.getByText('Your answer')).toBeInTheDocument();
    expect(screen.getByText('“See you there!”')).toBeInTheDocument(); // own wish pinned on the wall
    await userEvent.click(screen.getByRole('button', { name: /Change my answer/ }));
    expect(screen.getByRole('button', { name: 'Send my RSVP' })).toBeInTheDocument();
  });

  it('asks for the personal link when there is none, and respects the deadline', () => {
    const { unmount } = render(<SiteRenderer payload={bash()} />);
    expect(screen.getByText(/RSVPs are personal for this party/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send my RSVP' })).not.toBeInTheDocument();
    unmount();
    render(<SiteRenderer payload={bash({ guest: guest(), guestToken: 'tok', rsvp: { ...bash().rsvp, open: false, reason: 'RSVPs closed on 1 March.' } })} />);
    expect(screen.getByText('RSVPs closed on 1 March.')).toBeInTheDocument();
  });

  it('blows out the candles when the button is held', async () => {
    render(<SiteRenderer payload={bash()} />);
    const btn = screen.getByRole('button', { name: /Hold to blow out/ });
    fireEvent.pointerDown(btn);
    await waitFor(() => expect(screen.getByText('Make a wish, Kavya!')).toBeInTheDocument(), { timeout: 4000 });
    expect(screen.getByRole('button', { name: 'Light the candles again' })).toBeInTheDocument();
  });

  it('never saves replies from a template preview', async () => {
    const onRsvp = vi.fn();
    render(<SiteRenderer payload={bash({ mode: 'template' })} onRsvp={onRsvp} />);
    expect(screen.getByText('Dear Sanduni,')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: /Can’t make it/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Send my RSVP' }));
    expect(await screen.findByText(/Preview only/)).toBeInTheDocument();
    expect(onRsvp).not.toHaveBeenCalled();
  });
});
