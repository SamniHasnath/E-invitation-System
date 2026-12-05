import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from '../SiteRenderer';
import { DEFAULT_THEME, type SitePayload } from '../types';
import { makePayload } from '../../test/sitePayload';

const engagement = (over: Partial<SitePayload> = {}): SitePayload =>
  makePayload({
    template: { id: 't-me', name: 'Zahra & Rayyan', style: 'Muslim Engagement', category: { slug: 'engagement', name: 'Engagement' } },
    theme: { ...DEFAULT_THEME, preset: 'muslim-engagement', opening: 'none', animation: 'none' },
    sections: [
      { id: 'hero', type: 'HERO', title: '{{brideName}} & {{groomName}}', subtitle: 'Together with their families', body: null, config: {}, style: {} },
      { id: 'card', type: 'INTRO', title: null, subtitle: null, body: null, config: {}, style: {} },
      { id: 'events', type: 'SCHEDULE', title: 'The Ceremonies', subtitle: null, body: null, config: {}, style: {} },
      { id: 'couple', type: 'STORY', title: 'the Couple', subtitle: 'Meet', body: null, config: {}, style: {} },
      { id: 'gallery', type: 'GALLERY', title: 'Gallery', subtitle: null, body: null, config: {}, style: {} },
      { id: 'notes', type: 'DRESS_CODE', title: 'Before You Arrive', subtitle: null, body: null, config: {}, style: {} },
      { id: 'rsvp', type: 'RSVP', title: 'Will you join us?', subtitle: null, body: null, config: {}, style: {} },
      { id: 'foot', type: 'FOOTER', title: 'Until Forever', subtitle: null, body: null, config: {}, style: {} },
    ],
    values: {
      brideName: 'Zahra', groomName: 'Rayyan', brideNameArabic: 'زهراء', brideParents: 'Mr. Mohamed Rizwan & Mrs. Fathima Rizwan',
      eventDate: new Date(Date.now() + 40 * 864e5).toISOString(), venue: 'The Grand Crescent Hall', location: 'Colombo, Sri Lanka',
      verseArabic: 'وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً', verseText: 'And He placed between you love and mercy.', verseRef: 'Surah Ar-Rum 30:21',
      events: [
        { title: 'The Engagement | الخطوبة', time: '21st Mar 2027 · 5:30 PM', subtitle: 'The Grand Crescent Hall', description: 'Rings are exchanged.\nFamilies welcome each other\nExchange of rings' },
      ],
      moments: [{ title: 'The iftar where it began' }],
      notes: [{ title: 'Dress for the occasion', description: 'Modest, festive attire.' }, { title: 'Meet us in Colombo', description: 'Parking on site.' }],
      story: 'It began at a friend’s iftar.',
    },
    ...over,
  });

describe('Muslim Engagement design (theme preset "muslim-engagement")', () => {
  it('renders hero, invitation card, ceremonies, couple, gallery, notes and finale from the payload', () => {
    const { container } = render(<SiteRenderer payload={engagement()} />);
    expect(container.querySelector('[data-preset="muslim-engagement"]')).not.toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Zahra', 'Rayyan']);
    expect(screen.getByText('زهراء')).toBeInTheDocument();
    expect(screen.getByText(/Surah Ar-Rum 30:21/)).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: 'The Engagement' }).length).toBeGreaterThan(0);
    expect(screen.getByText('Exchange of rings')).toBeInTheDocument();
    expect(screen.getByText('It began at a friend’s iftar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'The iftar where it began' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'OPEN IN MAPS' })).toBeInTheDocument();
    expect(screen.getByRole('timer')).toBeInTheDocument();
  });

  it('sends an accepted RSVP with identity and party size on the live site', async () => {
    const onRsvp = vi.fn().mockResolvedValue(undefined);
    render(<SiteRenderer payload={engagement()} onRsvp={onRsvp} />);
    await userEvent.click(screen.getByRole('button', { name: /YES, I'LL BE THERE/ }));
    await userEvent.type(screen.getByLabelText('Full name'), 'Amina Fazil');
    await userEvent.type(screen.getByLabelText('Email'), 'amina@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'More guests' }));
    await userEvent.click(screen.getByRole('button', { name: 'CONFIRM RSVP' }));
    await waitFor(() => expect(onRsvp).toHaveBeenCalledWith(expect.objectContaining({ status: 'ACCEPTED', name: 'Amina Fazil', email: 'amina@example.com', attendingCount: 2 })));
    expect(await screen.findByText(/Jazakallahu khairan/)).toBeInTheDocument();
  });

  it('never saves replies from a template preview', async () => {
    const onRsvp = vi.fn();
    render(<SiteRenderer payload={engagement({ mode: 'template' })} onRsvp={onRsvp} embedded />);
    expect(screen.getByText('Mr. & Mrs. Fazil')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Sorry, I can't make it/ }));
    // the preview reply waits ~700 ms on purpose; allow for a busy test run
    expect(await screen.findByText(/Preview only/, undefined, { timeout: 4000 })).toBeInTheDocument();
    expect(onRsvp).not.toHaveBeenCalled();
  });

  it('shows the doors first and opens them on tap', async () => {
    render(<SiteRenderer payload={engagement({ theme: { ...DEFAULT_THEME, preset: 'muslim-engagement', opening: 'gate', animation: 'rich' }, sections: [{ id: 'o', type: 'OPENING', title: null, subtitle: null, body: null, config: {}, style: {} }, ...engagement().sections] })} embedded />);
    const door = screen.getByRole('button', { name: 'Open the invitation' });
    await userEvent.click(door);
    expect(document.querySelector('.hero-stage.go')).not.toBeNull();
  });
});
