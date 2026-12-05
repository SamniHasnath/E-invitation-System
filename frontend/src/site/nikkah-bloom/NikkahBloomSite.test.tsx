import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from '../SiteRenderer';
import { DEFAULT_THEME, type SitePayload } from '../types';
import { makePayload } from '../../test/sitePayload';

const sec = (id: string, type: string, title: string | null = null) => ({ id, type, title, subtitle: null, body: null, config: {}, style: {} });

const nikkah = (over: Partial<SitePayload> = {}): SitePayload =>
  makePayload({
    template: { id: 't-nb', name: 'Elegant Bloom', style: 'Nikkah Ceremony', category: { slug: 'wedding', name: 'Wedding' } },
    theme: { ...DEFAULT_THEME, preset: 'nikkah-bloom', opening: 'none', animation: 'none' },
    sections: [
      sec('hero', 'HERO'), sec('verse', 'INTRO'), sec('story', 'STORY', 'Our Story'), sec('details', 'EVENT_DETAILS'),
      sec('sched', 'SCHEDULE'), sec('gallery', 'GALLERY'), sec('venue', 'LOCATION'), sec('count', 'COUNTDOWN'), sec('rsvp', 'RSVP'), sec('foot', 'FOOTER'),
    ],
    values: {
      brideName: 'Sara', groomName: 'Hamza', eventDate: new Date(Date.now() + 40 * 864e5).toISOString(),
      venue: 'Al-Noor Banquet Hall', venueAddress: 'Model Town, Lahore', story: 'Our families met over chai.',
      schedule: [{ time: '4:30 PM', title: 'Nikkah ceremony', description: 'Ijab & qubool' }],
    },
    ...over,
  });

describe('Nikkah Bloom design (theme preset "nikkah-bloom")', () => {
  it('renders the invitation card and every section from the payload', () => {
    const { container } = render(<SiteRenderer payload={nikkah()} />);
    expect(container.querySelector('[data-preset="nikkah-bloom"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nikkah');
    expect(screen.getAllByText(/Sara/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Al-Noor Banquet Hall').length).toBeGreaterThan(0);
    expect(screen.getByText(/Surah Ar-Rum 30:21/)).toBeInTheDocument();
    expect(screen.getByText('Our families met over chai.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nikkah ceremony' })).toBeInTheDocument();
    expect(screen.getByRole('timer')).toBeInTheDocument();
    expect(screen.getAllByText('A day of prayers, a lifetime of togetherness')).toHaveLength(2); // hero plaque + footer
  });

  it('keeps content from the earlier wedding design (same field keys)', () => {
    render(<SiteRenderer payload={nikkah({ values: { ...nikkah().values, dressCode: 'Formal · Pastels', giftInfo: 'Duas are the best gift.' }, sections: [...nikkah().sections, sec('dress', 'DRESS_CODE'), sec('gifts', 'GIFTS')] })} />);
    expect(screen.getByText('Formal · Pastels')).toBeInTheDocument();
    expect(screen.getByText('Duas are the best gift.')).toBeInTheDocument();
  });

  it('sends an accepted RSVP on the live site', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    render(<SiteRenderer payload={nikkah()} onRsvp={onRsvp} />);
    await userEvent.click(screen.getByRole('button', { name: 'Joyfully accept' }));
    await userEvent.type(screen.getByPlaceholderText('Your full name'), 'Amina Khan');
    await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'amina@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'More guests' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send my reply' }));
    await waitFor(() => expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED', name: 'Amina Khan', email: 'amina@example.com', attendingCount: 2 })));
    expect(await screen.findByText('Jazakallah Khair')).toBeInTheDocument();
  });

  it('opens the curtains on tap and never saves replies from a template preview', async () => {
    const onRsvp = vi.fn();
    const payload = nikkah({ mode: 'template', theme: { ...DEFAULT_THEME, preset: 'nikkah-bloom', opening: 'curtain', animation: 'rich' }, sections: [sec('o', 'OPENING'), ...nikkah().sections] });
    const { container } = render(<SiteRenderer payload={payload} onRsvp={onRsvp} embedded />);
    await userEvent.click(screen.getByRole('button', { name: 'Open the invitation' }));
    expect(container.querySelector('section.go')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Regretfully decline' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send my reply' }));
    expect(await screen.findByText(/Preview only/)).toBeInTheDocument();
    expect(onRsvp).not.toHaveBeenCalled();
  });
});
