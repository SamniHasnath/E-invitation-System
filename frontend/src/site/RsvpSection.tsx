import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { toApiError } from '../services/api/errors';
import { Shell, type SectionProps } from './sections';
import { Reveal, Tilt, useSite } from './SiteContext';
import { alpha, longDate } from './theme';
import type { RsvpInput } from './types';
import { ConfettiBurst } from './Effects';

type Choice = 'ACCEPTED' | 'MAYBE' | 'DECLINED';
const CHOICES: { value: Choice; label: string; icon: string }[] = [
  { value: 'ACCEPTED', label: 'Joyfully accept', icon: '✓' },
  { value: 'MAYBE', label: 'Maybe', icon: '?' },
  { value: 'DECLINED', label: 'Regretfully decline', icon: '✕' },
];
const ANSWER: Record<string, string> = { ACCEPTED: 'You’re coming!', MAYBE: 'You might come', DECLINED: 'You can’t make it', PENDING: '' };

/**
 * RSVP form shared by every template.
 *  - live + personal link: answers for that guest (update allowed unless the host disabled it)
 *  - live + no link: open RSVP with name + email, if the host allows it
 *  - template / preview: fully interactive but nothing is saved
 */
export function RsvpSection(props: SectionProps) {
  const { payload, theme, onRsvp } = useSite();
  const { rsvp, guest } = payload;
  const isPreview = payload.mode !== 'live';
  const responded = !!guest && guest.rsvpStatus !== 'PENDING';
  const [editing, setEditing] = useState(!responded);
  const [status, setStatus] = useState<Choice | null>(responded ? (guest!.rsvpStatus as Choice) : null);
  const [count, setCount] = useState(guest?.attendingCount ?? 1);
  const [form, setForm] = useState({ name: '', email: '', phone: guest?.phone ?? '', companyName: guest?.companyName ?? '', jobTitle: guest?.jobTitle ?? '', dietary: guest?.dietary ?? '', message: guest?.rsvpMessage ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  /** Increments on each saved "accept" so the confetti replays. */
  const [celebrate, setCelebrate] = useState(0);

  const maxParty = guest ? guest.partySize : rsvp.maxPartySize;
  const openForm = !guest && rsvp.allowOpenRsvp;
  const canAnswer = rsvp.open && (!!guest || openForm || isPreview) && (!responded || rsvp.allowUpdates || editing);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!status) errs.status = 'Please choose an answer';
    if (!guest && !isPreview) {
      if (!form.name.trim()) errs.name = 'Please enter your name';
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Please enter a valid email';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const input: RsvpInput = {
      status: status!,
      ...(payload.guestToken ? { guestToken: payload.guestToken, ...(form.phone.trim() ? { phone: form.phone.trim() } : {}) } : { name: form.name.trim(), email: form.email.trim(), ...(form.phone.trim() ? { phone: form.phone.trim() } : {}) }),
      companyName: form.companyName.trim() || null,
      jobTitle: form.jobTitle.trim() || null,
      ...(status === 'ACCEPTED' && rsvp.collectAttendingCount ? { attendingCount: count } : {}),
      ...(rsvp.collectDietary && form.dietary.trim() ? { dietary: form.dietary.trim() } : {}),
      ...(rsvp.collectMessage && form.message.trim() ? { message: form.message.trim() } : {}),
    };
    if (isPreview || !onRsvp) {
      setDone('Preview only — this response was not saved.');
      setEditing(false);
      if (status === 'ACCEPTED') setCelebrate((n) => n + 1);
      return;
    }
    setBusy(true);
    try {
      await onRsvp(input);
      setDone(status === 'DECLINED' ? 'Thank you for letting us know. You will be missed!' : 'Thank you! Your reply has been saved.');
      setEditing(false);
      if (status === 'ACCEPTED') setCelebrate((n) => n + 1);
    } catch (err) {
      const api = toApiError(err);
      setErrors({ ...api.fieldErrors, form: api.message });
    } finally {
      setBusy(false);
    }
  }

  const deadline = rsvp.deadline ? longDate(rsvp.deadline) : null;

  return (
    <Shell {...props} fallbackTitle="RSVP">
      <Reveal kind="rise" className="mx-auto max-w-xl text-left">
        <Tilt max={4} idle={false} tap={false} glare={false}>
        <div className="s-card relative px-6 py-8 @md:px-10" style={{ boxShadow: `0 30px 70px -40px ${alpha(theme.primary, 0.7)}` }}>
          {celebrate > 0 && !editing && <ConfettiBurst key={celebrate} />}
          {payload.guestLinkInvalid && (
            <p className="mb-5 rounded-xl px-4 py-3 text-sm" style={{ background: alpha(theme.accent, 0.14) }}>
              Your personal link is no longer valid. Please ask your host for a new one{rsvp.allowOpenRsvp ? ', or reply below' : ''}.
            </p>
          )}
          {guest && <p className="s-heading mb-1 text-2xl">Dear {guest.name},</p>}
          {deadline && rsvp.open && <p className="s-muted mb-6 text-sm">Kindly reply by {deadline}.</p>}

          {!rsvp.open ? (
            <p className="text-center text-lg" style={{ fontFamily: 'var(--s-heading)' }}>{rsvp.reason}</p>
          ) : !guest && !openForm && !isPreview ? (
            <p className="s-muted text-center">Please reply using the personal invitation link your host sent you.</p>
          ) : (
            <AnimatePresence mode="wait">
              {!editing ? (
                <motion.div key="summary" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center" role="status">
                  <motion.div
                    className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-2xl s-pulse"
                    style={{ background: theme.primary, color: theme.background }}
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.05 }}
                  >
                    {status === 'DECLINED' ? '♡' : '✓'}
                  </motion.div>
                  <p className="s-heading text-2xl">{ANSWER[status ?? guest?.rsvpStatus ?? 'PENDING']}</p>
                  {status === 'ACCEPTED' && rsvp.collectAttendingCount && <p className="s-muted mt-1">{count} {count === 1 ? 'guest' : 'guests'}</p>}
                  {done && <p className="s-muted mt-3 text-sm">{done}</p>}
                  {(rsvp.allowUpdates || isPreview) && (
                    <button type="button" className="s-btn-ghost mt-6" onClick={() => { setEditing(true); setDone(null); }}>Change my reply</button>
                  )}
                </motion.div>
              ) : canAnswer ? (
                <motion.form key="form" onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                  {errors.form && <p role="alert" className="rounded-xl px-4 py-3 text-sm" style={{ background: 'rgb(179 38 30 / 0.1)', color: '#b3261e' }}>{errors.form}</p>}
                  {!guest && (
                    <div className="grid gap-4 @md:grid-cols-2">
                      <Field label="Your name" error={errors.name}><input className="s-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" /></Field>
                      <Field label="Email" error={errors.email}><input className="s-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" /></Field>
                      <Field label="Phone (optional)"><input className="s-input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></Field>
                    </div>
                  )}
                  {guest && <Field label="Phone (optional)"><input className="s-input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" /></Field>}
                  <div className="grid gap-4 @md:grid-cols-2">
                    <Field label="Company / organization (optional)"><input className="s-input" value={form.companyName} maxLength={100} onChange={(e) => setForm({ ...form, companyName: e.target.value })} autoComplete="organization" /></Field>
                    <Field label="Job designation (optional)"><input className="s-input" value={form.jobTitle} maxLength={100} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} autoComplete="organization-title" /></Field>
                  </div>
                  <fieldset>
                    <legend className="s-label">Will you attend?</legend>
                    <div className="grid gap-2 @md:grid-cols-3" role="radiogroup">
                      {CHOICES.map((c) => {
                        const active = status === c.value;
                        return (
                          <motion.button type="button" role="radio" aria-checked={active} key={c.value} onClick={() => setStatus(c.value)}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center justify-center gap-2 rounded-[calc(var(--s-radius)*0.7+4px)] px-3 py-3 text-sm font-semibold transition-colors"
                            style={{ border: `1.5px solid ${active ? theme.primary : alpha(theme.accent, 0.4)}`, background: active ? theme.primary : 'transparent', color: active ? theme.background : 'var(--s-text)', boxShadow: active ? `0 10px 24px -12px ${alpha(theme.primary, 0.8)}` : 'none' }}>
                            <motion.span aria-hidden="true" animate={active ? { scale: [1, 1.5, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>{c.icon}</motion.span>{c.label}
                          </motion.button>
                        );
                      })}
                    </div>
                    {errors.status && <p role="alert" className="mt-1.5 text-xs" style={{ color: '#b3261e' }}>{errors.status}</p>}
                  </fieldset>
                  {status === 'ACCEPTED' && rsvp.collectAttendingCount && (
                    <Field label={`Number attending${maxParty > 1 ? ` (up to ${maxParty})` : ''}`} error={errors.attendingCount}>
                      <select className="s-input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                        {Array.from({ length: maxParty }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                      </select>
                    </Field>
                  )}
                  {status !== 'DECLINED' && rsvp.collectDietary && (
                    <Field label="Dietary requirements (optional)"><input className="s-input" value={form.dietary} maxLength={300} onChange={(e) => setForm({ ...form, dietary: e.target.value })} placeholder="e.g. vegetarian, nut allergy" /></Field>
                  )}
                  {rsvp.collectMessage && (
                    <Field label="A message for the hosts (optional)"><textarea className="s-input min-h-[90px]" value={form.message} maxLength={500} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
                  )}
                  <button type="submit" className="s-btn w-full" disabled={busy}>{busy ? 'Sending…' : 'Send my reply'}</button>
                  {isPreview && <p className="s-muted text-center text-xs">Preview — responses are not saved.</p>}
                </motion.form>
              ) : (
                <p className="s-muted text-center">You have already replied. Please contact your host to change your answer.</p>
              )}
            </AnimatePresence>
          )}
        </div>
        </Tilt>
      </Reveal>
    </Shell>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block">
        <span className="s-label">{label}</span>
        {children}
      </label>
      {error && <p role="alert" className="mt-1.5 text-xs" style={{ color: '#b3261e' }}>{error}</p>}
    </div>
  );
}
