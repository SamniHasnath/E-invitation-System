import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SiteRenderer } from './SiteRenderer';
import { DEFAULT_THEME } from './types';
import { makePayload } from '../test/sitePayload';

describe('Noor-e-Nikah template preset', () => {
  it('renders the photo-led couple invitation, programme, guest notes and sample-art disclosure', () => {
    const payload = makePayload({
      template: { id: 't-noor', name: 'Noor-e-Nikah', style: 'Nikah & Walima', category: { slug: 'wedding', name: 'Wedding' } },
      theme: { ...DEFAULT_THEME, preset: 'noor-e-nikah', heroLayout: 'arch', opening: 'none', animation: 'none' },
      sections: [
        { id: 'hero', type: 'HERO', title: '{{brideName}} & {{groomName}}', subtitle: 'Together with their families', body: null, config: {}, style: {} },
        { id: 'invite', type: 'INTRO', title: 'With our families', subtitle: 'A warm invitation', body: null, config: {}, style: {} },
        { id: 'story', type: 'STORY', title: 'Our story', subtitle: null, body: null, config: {}, style: {} },
        { id: 'events', type: 'SCHEDULE', title: 'Wedding celebrations', subtitle: null, body: null, config: {}, style: {} },
        { id: 'faq', type: 'FAQ', title: 'Guest information', subtitle: null, body: null, config: {}, style: {} },
      ],
      values: {
        brideName: 'Hana', groomName: 'Zayd', eventDate: new Date(Date.now() + 20 * 864e5).toISOString(),
        coverImage: '/templates/noor-e-nikah/01_bride_and_groom_hero.jpg',
        message: 'We warmly invite you to our Nikah and Walima.',
        story: 'A note from the couple.',
        storyMilestones: [{ time: '2025', title: 'Families meet', description: 'A first family gathering.' }],
        schedule: [{ time: '10:00 AM', title: 'Nikah ceremony', subtitle: 'Crescent Hall · Colombo', description: 'Separate seating is arranged.' }],
        faqs: [{ title: 'Is parking available?', description: 'Parking is available at the venue.' }],
      },
    });

    const { container } = render(<SiteRenderer payload={payload} showOpening={false} />);
    expect(container.querySelector('[data-preset="noor-e-nikah"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Hana.*&.*Zayd/);
    expect(screen.getByText(/Sample artwork is AI-generated concept imagery/)).toBeInTheDocument();
    expect(screen.getByText('Nikah ceremony')).toBeInTheDocument();
    expect(screen.getByText('Families meet')).toBeInTheDocument();
    expect(screen.getByText('Is parking available?')).toBeInTheDocument();
    expect(container.querySelector('img[alt*="AI-generated wedding couple concept"]')).not.toBeNull();
  });
});
