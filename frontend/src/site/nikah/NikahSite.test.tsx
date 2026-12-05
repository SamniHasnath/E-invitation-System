import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from '../SiteRenderer';
import { DEFAULT_THEME, type SitePayload } from '../types';
import { makePayload } from '../../test/sitePayload';

const nikah = (over: Partial<SitePayload> = {}): SitePayload =>
  makePayload({
    template: { id: 't-nikah', name: 'Nikah · Emerald & Gold', style: 'Islamic Wedding', category: { slug: 'wedding', name: 'Wedding' } },
    theme: { ...DEFAULT_THEME, preset: 'nikah', primary: '#0E3B31', accent: '#C9A14A', background: '#FBF8F1', opening: 'none', animation: 'none' },
    sections: [
      { id: 'hero', type: 'HERO', title: '{{brideName}} & {{groomName}}', subtitle: null, body: null, config: {}, style: {} },
      { id: 'verse', type: 'INTRO', title: null, subtitle: null, body: null, config: {}, style: {} },
      { id: 'couple', type: 'STORY', title: 'The bride & groom', subtitle: null, body: null, config: {}, style: {} },
      { id: 'events', type: 'SCHEDULE', title: 'Wedding events', subtitle: null, body: null, config: {}, style: {} },
      { id: 'rsvp', type: 'RSVP', title: 'Kindly RSVP', subtitle: null, body: null, config: {}, style: {} },
      { id: 'faq', type: 'FAQ', title: null, subtitle: null, body: null, config: {}, style: {} },
      { id: 'foot', type: 'FOOTER', title: null, subtitle: null, body: null, config: {}, style: {} },
    ],
    values: {
      brideName: 'Aysha', groomName: 'Imran', brideFullName: 'Fathima Aysha Rifka', brideParents: 'Mr. Rizwan & Mrs. Shamila',
      eventDate: new Date(Date.now() + 40 * 864e5).toISOString(),
      verseArabic: 'وَمِنْ آيَاتِهِ', verseText: 'And among His signs…', verseRef: 'Surah Ar-Rum 30:21',
      events: [{ title: 'Nikah Ceremony', time: 'Sun 14 Feb 2027 · 10:00 AM – 11:30 AM', subtitle: 'Al-Noor Masjid — Galle Road, Colombo 06', description: 'The marriage contract.\nPrayer: Wudu facilities available.' }],
      faqs: [{ title: 'Will the food be halal?', description: 'Yes, all food is 100% halal.' }],
      contactName: 'Mr. Rizwan', contactPhone: '+94 77 123 4567',
    },
    ...over,
  });

describe('Nikah design (theme preset "nikah")', () => {
  it('renders the arch hero, verse, couple, events, FAQ and dua footer from the payload', () => {
    const { container } = render(<SiteRenderer payload={nikah()} />);
    expect(container.querySelector('[data-preset="nikah"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Aysha.*&.*Imran/);
    expect(screen.getByRole('timer')).toBeInTheDocument();
    expect(screen.getByText(/Surah Ar-Rum 30:21/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Fathima Aysha Rifka' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nikah Ceremony' })).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText('Wudu facilities available.')).toBeInTheDocument();
    expect(screen.getByText('Will the food be halal?')).toBeInTheDocument();
    expect(screen.getByText('Mr. Rizwan')).toBeInTheDocument();
  });

  it('submits an open RSVP through the platform on the live site', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    render(<SiteRenderer payload={nikah()} onRsvp={onRsvp} />);
    await userEvent.type(screen.getByLabelText(/Full name/), 'Hashim Family');
    await userEvent.type(screen.getByLabelText(/Email/), 'hashim@example.com');
    await userEvent.click(screen.getByLabelText('Yes, in shā’ Allāh'));
    await userEvent.click(screen.getByRole('button', { name: 'More guests' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send RSVP' }));
    expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED', name: 'Hashim Family', email: 'hashim@example.com', attendingCount: 2 }));
    expect(await screen.findByText('Thank you for your RSVP')).toBeInTheDocument();
  });

  it('template previews never save an RSVP', async () => {
    const onRsvp = vi.fn();
    render(<SiteRenderer payload={nikah({ mode: 'template' })} onRsvp={onRsvp} embedded />);
    await userEvent.click(screen.getByLabelText('Not sure yet'));
    await userEvent.click(screen.getByRole('button', { name: 'Send RSVP' }));
    expect(onRsvp).not.toHaveBeenCalled();
    expect(screen.getByText(/Preview only/)).toBeInTheDocument();
  });
});
