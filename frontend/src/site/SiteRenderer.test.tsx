import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SiteRenderer } from './SiteRenderer';
import { interpolate } from './theme';
import { makePayload } from '../test/sitePayload';

describe('interpolate (template copy placeholders)', () => {
  it('fills placeholders from invitation values and formats dates', () => {
    expect(interpolate('{{brideName}} & {{groomName}}', { brideName: 'Ayesha', groomName: 'Imran' })).toBe('Ayesha & Imran');
    expect(interpolate('Reply by {{rsvpDeadline}}', { rsvpDeadline: '2027-03-20T10:00:00.000Z' })).toMatch(/Reply by 20 March 2027/);
  });
  it('returns empty when every placeholder is empty (so callers fall back)', () => {
    expect(interpolate('{{brideName}} & {{groomName}}', {})).toBe('');
    expect(interpolate('{{celebrantName}} is turning {{age}}!', { celebrantName: 'Sam' })).toBe('Sam is turning !');
  });
});

describe('SiteRenderer (reusable invitation website)', () => {
  it('renders the template sections with the customer’s data', () => {
    render(<SiteRenderer payload={makePayload()} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Ayesha.*Imran/);
    expect(screen.getByRole('timer')).toBeInTheDocument();
    expect(screen.getByText('Ceremony')).toBeInTheDocument();
    expect(screen.getByText('Reception')).toBeInTheDocument();
    expect(screen.getByText('With love, Ayesha & Imran')).toBeInTheDocument();
  });

  it('hides sections that have no content (story and gallery are empty here)', () => {
    const { container } = render(<SiteRenderer payload={makePayload()} />);
    expect(container.querySelector('[data-section="STORY"]')).toBeNull();
    expect(container.querySelector('[data-section="GALLERY"]')).toBeNull();
    expect(container.querySelector('[data-section="SCHEDULE"]')).not.toBeNull();
  });

  it('the same template renders different customers independently', () => {
    const { unmount } = render(<SiteRenderer payload={makePayload()} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Ayesha/);
    unmount();
    render(<SiteRenderer payload={makePayload({ values: { ...makePayload().values, brideName: 'Nila', groomName: 'Arjun' } })} />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Nila.*Arjun/);
    expect(screen.queryByText(/Ayesha/)).toBeNull();
  });

  it('preview mode never submits RSVPs', async () => {
    const onRsvp = vi.fn();
    render(<SiteRenderer payload={makePayload({ mode: 'template' })} onRsvp={onRsvp} />);
    const rsvp = document.querySelector('[data-section="RSVP"]') as HTMLElement;
    await userEvent.click(within(rsvp).getByRole('radio', { name: /accept/i }));
    await userEvent.click(within(rsvp).getByRole('button', { name: /send my reply/i }));
    expect(onRsvp).not.toHaveBeenCalled();
    expect(await within(rsvp).findByText(/Preview only/)).toBeInTheDocument();
  });

  it('celebrates an accepted RSVP with confetti (only when the template is animated)', async () => {
    const animated = makePayload({ mode: 'template', theme: { ...makePayload().theme, animation: 'subtle' } });
    const { unmount } = render(<SiteRenderer payload={animated} />);
    let rsvp = document.querySelector('[data-section="RSVP"]') as HTMLElement;
    expect(within(rsvp).queryByTestId('confetti')).toBeNull();
    await userEvent.click(within(rsvp).getByRole('radio', { name: /accept/i }));
    await userEvent.click(within(rsvp).getByRole('button', { name: /send my reply/i }));
    expect(await within(rsvp).findByTestId('confetti')).toBeInTheDocument();
    // animated names still expose the full text to assistive tech
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Ayesha.*Imran/);
    unmount();

    // a declined reply, or a template with animation off, gets no confetti
    render(<SiteRenderer payload={makePayload({ mode: 'template' })} />);
    rsvp = document.querySelector('[data-section="RSVP"]') as HTMLElement;
    await userEvent.click(within(rsvp).getByRole('radio', { name: /accept/i }));
    await userEvent.click(within(rsvp).getByRole('button', { name: /send my reply/i }));
    await within(rsvp).findByText(/Preview only/);
    expect(within(rsvp).queryByTestId('confetti')).toBeNull();
  });

  it('shows why RSVPs are closed', () => {
    render(<SiteRenderer payload={makePayload({ rsvp: { ...makePayload().rsvp, open: false, reason: 'RSVPs for this event have closed.' } })} />);
    expect(screen.getByText('RSVPs for this event have closed.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /send my reply/i })).toBeNull();
  });

  it('shows the opening screen first when the template has one, and it can be skipped', async () => {
    const payload = makePayload({ theme: { ...makePayload().theme, opening: 'envelope' }, sections: [{ id: 'o', type: 'OPENING', title: '{{brideName}} & {{groomName}}', subtitle: 'Tap to open', body: null, config: {}, style: {} }, ...makePayload().sections] });
    render(<SiteRenderer payload={payload} />);
    expect(screen.getByRole('button', { name: /open the invitation/i })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});
