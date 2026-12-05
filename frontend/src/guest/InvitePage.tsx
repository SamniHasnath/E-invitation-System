import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { publicApi } from '../services/api/domain';
import { toApiError } from '../services/api/errors';
import { SiteRenderer } from '../site/SiteRenderer';
import type { RsvpInput, SitePayload } from '../site/types';
import { Spinner } from '../components/ui/Spinner';
import { Logo } from '../components/ui/Logo';

const tokenKey = (slug: string) => `vv-rsvp-${slug}`;
const readToken = (slug: string) => {
  try { return localStorage.getItem(tokenKey(slug)); } catch { return null; }
};
const saveToken = (slug: string, token: string | null) => {
  try { if (token) localStorage.setItem(tokenKey(slug), token); } catch { /* storage unavailable */ }
};

/**
 * Public invitation website: /invite/<slug>[?g=<personal token>]
 * No account needed. A personal token (from the link, or remembered after an
 * open RSVP on this device) lets the guest see and change their own reply.
 */
export function InvitePage() {
  const { slug = '' } = useParams();
  const [params] = useSearchParams();
  const [payload, setPayload] = useState<SitePayload | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);

  const load = useCallback(async () => {
    const urlToken = params.get('g');
    const token = urlToken ?? readToken(slug);
    try {
      const p = await publicApi.invite(slug, token);
      if (urlToken && p.guest) saveToken(slug, urlToken);
      setPayload(p);
    } catch (e) {
      const err = toApiError(e);
      setError({ status: err.status, message: err.message });
    }
  }, [slug, params]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const v = payload?.values;
    if (v) document.title = String(v.hostNames || v.title || 'You are invited');
  }, [payload]);

  const onRsvp = async (input: RsvpInput) => {
    const next = await publicApi.rsvp(slug, input);
    saveToken(slug, next.guestToken);
    setPayload(next);
  };

  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-6 text-center">
        <Logo />
        <h1 className="mt-10 font-heading font-semibold text-2xl text-cocoa">{error.status === 404 ? 'Invitation not found' : 'Something went wrong'}</h1>
        <p className="mt-3 max-w-md text-muted">{error.message}</p>
        {error.status !== 404 && <button onClick={() => { setError(null); void load(); }} className="mt-6 rounded-full border border-beige px-5 py-2 text-sm text-cocoa">Try again</button>}
        <Link to="/" className="mt-10 text-xs uppercase tracking-[0.25em] text-gold-dark">InviteAura</Link>
      </div>
    );
  }
  if (!payload) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-ivory" role="status" aria-label="Loading invitation">
        <Spinner />
      </div>
    );
  }
  return (
    <div className="force-light">
      <SiteRenderer payload={payload} onRsvp={onRsvp} openingStorageKey={`vv-opened-${slug}`} />
    </div>
  );
}

/** Legacy personal links (/i/<token>) → the new invitation website. */
export function LegacyInviteRedirect() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    publicApi.resolveGuestLink(token)
      .then(({ slug }) => navigate(`/invite/${slug}?g=${encodeURIComponent(token)}`, { replace: true }))
      .catch(() => setFailed(true));
  }, [token, navigate]);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-6 text-center">
      {failed ? (
        <>
          <h1 className="font-heading font-semibold text-2xl text-cocoa">This invitation link is not valid</h1>
          <p className="mt-3 text-muted">Please check with your host for a new link.</p>
        </>
      ) : <Spinner />}
    </div>
  );
}
