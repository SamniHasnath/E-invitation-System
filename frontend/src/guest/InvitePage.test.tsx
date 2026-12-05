import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InvitePage, LegacyInviteRedirect } from './InvitePage';
import { apiError, renderRoutes } from '../test/utils';
import { makePayload } from '../test/sitePayload';

const api = vi.hoisted(() => ({ invite: vi.fn(), rsvp: vi.fn(), resolveGuestLink: vi.fn(), settings: vi.fn() }));
vi.mock('../services/api/domain', async (orig) => ({ ...(await orig<object>()), publicApi: api }));

const routes = [
  { path: '/invite/:slug', element: <InvitePage /> },
  { path: '/i/:token', element: <LegacyInviteRedirect /> },
];
const rsvpSection = () => document.querySelector('[data-section="RSVP"]') as HTMLElement;

describe('Public invitation website', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('opens without login and passes the personal token to the API', async () => {
    api.invite.mockResolvedValue(makePayload({ guest: { name: 'Ravi Kumar', partySize: 3, rsvpStatus: 'PENDING', attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null }, guestToken: 'tok.abc' }));
    renderRoutes(routes, { path: '/invite/ayesha-imran?g=tok.abc' });
    expect(await screen.findByText('Dear Ravi Kumar,')).toBeInTheDocument();
    expect(api.invite).toHaveBeenCalledWith('ayesha-imran', 'tok.abc');
    expect(localStorage.getItem('vv-rsvp-ayesha-imran')).toBe('tok.abc');
  });

  it('a guest with a personal link RSVPs within their party size', async () => {
    const guest = { name: 'Ravi Kumar', partySize: 3, rsvpStatus: 'PENDING' as const, attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null };
    api.invite.mockResolvedValue(makePayload({ guest, guestToken: 'tok.abc' }));
    api.rsvp.mockResolvedValue(makePayload({ guest: { ...guest, rsvpStatus: 'ACCEPTED', attendingCount: 2 }, guestToken: 'tok.abc' }));
    renderRoutes(routes, { path: '/invite/ayesha-imran?g=tok.abc' });
    await screen.findByText('Dear Ravi Kumar,');
    const s = rsvpSection();
    await userEvent.click(within(s).getByRole('radio', { name: /accept/i }));
    const count = within(s).getByLabelText(/Number attending/);
    expect(within(count).getAllByRole('option')).toHaveLength(3);
    await userEvent.selectOptions(count, '2');
    await userEvent.click(within(s).getByRole('button', { name: /send my reply/i }));
    expect(api.rsvp).toHaveBeenCalledWith('ayesha-imran', expect.objectContaining({ status: 'ACCEPTED', guestToken: 'tok.abc', attendingCount: 2 }));
    expect(await within(rsvpSection()).findByText('You’re coming!')).toBeInTheDocument();
  });

  it('open RSVP requires name and email, then remembers the returned token', async () => {
    api.invite.mockResolvedValue(makePayload());
    api.rsvp.mockResolvedValue(makePayload({ guestToken: 'new.token', guest: { name: 'Kasun', partySize: 1, rsvpStatus: 'DECLINED', attendingCount: null, dietary: null, rsvpMessage: null, respondedAt: null } }));
    renderRoutes(routes, { path: '/invite/ayesha-imran' });
    await screen.findByRole('heading', { level: 1 });
    const s = rsvpSection();
    await userEvent.click(within(s).getByRole('radio', { name: /decline/i }));
    await userEvent.click(within(s).getByRole('button', { name: /send my reply/i }));
    expect(within(s).getByText('Please enter your name')).toBeInTheDocument();
    expect(api.rsvp).not.toHaveBeenCalled();
    await userEvent.type(within(s).getByLabelText('Your name'), 'Kasun');
    await userEvent.type(within(s).getByLabelText('Email'), 'kasun@x.com');
    await userEvent.click(within(s).getByRole('button', { name: /send my reply/i }));
    expect(api.rsvp).toHaveBeenCalledWith('ayesha-imran', expect.objectContaining({ name: 'Kasun', email: 'kasun@x.com', status: 'DECLINED' }));
    await screen.findByText('You can’t make it');
    expect(localStorage.getItem('vv-rsvp-ayesha-imran')).toBe('new.token');
  });

  it('shows the server’s duplicate-email message', async () => {
    api.invite.mockResolvedValue(makePayload());
    api.rsvp.mockRejectedValue(apiError(409, 'CONFLICT', 'A reply with this email already exists for this event.'));
    renderRoutes(routes, { path: '/invite/ayesha-imran' });
    await screen.findByRole('heading', { level: 1 });
    const s = rsvpSection();
    await userEvent.type(within(s).getByLabelText('Your name'), 'Imposter');
    await userEvent.type(within(s).getByLabelText('Email'), 'kasun@x.com');
    await userEvent.click(within(s).getByRole('radio', { name: /maybe/i }));
    await userEvent.click(within(s).getByRole('button', { name: /send my reply/i }));
    expect(await within(s).findByRole('alert')).toHaveTextContent('already exists');
  });

  it('when open RSVP is off, guests without a personal link are told to use it', async () => {
    api.invite.mockResolvedValue(makePayload({ rsvp: { ...makePayload().rsvp, allowOpenRsvp: false } }));
    renderRoutes(routes, { path: '/invite/ayesha-imran' });
    expect(await screen.findByText(/personal invitation link/)).toBeInTheDocument();
  });

  it('unknown or unpublished invitations show a friendly 404', async () => {
    api.invite.mockRejectedValue(apiError(404, 'NOT_FOUND', 'This invitation could not be found.'));
    renderRoutes(routes, { path: '/invite/nope' });
    expect(await screen.findByText('Invitation not found')).toBeInTheDocument();
  });

  it('legacy /i/<token> links redirect to the new website', async () => {
    api.resolveGuestLink.mockResolvedValue({ slug: 'ayesha-imran' });
    api.invite.mockResolvedValue(makePayload());
    const { router } = renderRoutes(routes, { path: '/i/abc.def' });
    await screen.findByRole('heading', { level: 1 });
    expect(router.state.location.pathname).toBe('/invite/ayesha-imran');
    expect(router.state.location.search).toBe('?g=abc.def');
  });
});
