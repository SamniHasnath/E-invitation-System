import { useState, type FormEvent } from 'react';
import { toApiError } from '../../services/api/errors';
import type { RsvpInput, SitePayload } from '../types';

export type RsvpChoice = 'ACCEPTED' | 'MAYBE' | 'DECLINED';

/**
 * RSVP behaviour shared by the full-page designs, matching the platform's public RSVP API
 * (POST via `onRsvp`, see guest/InvitePage):
 *  - personal link (guestToken): answers for that guest
 *  - no link: open RSVP with name + email, when the host allows it
 *  - template / draft previews: fully interactive, never saved
 */
export function useRsvpForm(payload: SitePayload, onRsvp?: (input: RsvpInput) => Promise<void>) {
  const { rsvp, guest } = payload;
  const isPreview = payload.mode !== 'live';
  const responded = !!guest && guest.rsvpStatus !== 'PENDING';
  const [editing, setEditing] = useState(!responded);
  const [status, setStatus] = useState<RsvpChoice | null>(responded ? (guest!.rsvpStatus as RsvpChoice) : null);
  const [count, setCount] = useState(guest?.attendingCount ?? 1);
  const [form, setForm] = useState({ name: '', email: '', phone: '', dietary: guest?.dietary ?? '', message: guest?.rsvpMessage ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  /** Increments after each accepted reply, for celebration effects. */
  const [celebrate, setCelebrate] = useState(0);

  const maxParty = guest ? guest.partySize : rsvp.maxPartySize;
  const canAnswer = rsvp.open && (!!guest || rsvp.allowOpenRsvp || isPreview);
  const needsIdentity = !guest;

  const setField = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  async function submit(e: FormEvent, messages: { declined: string; saved: string }) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!status) errs.status = 'Please let us know if you can attend';
    if (needsIdentity && !isPreview) {
      if (form.name.trim().length < 2) errs.name = 'Please enter your full name';
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errs.email = 'Please enter a valid email address';
    }
    if (Object.values(errs).some(Boolean)) { setErrors(errs); return; }
    setErrors({});
    const input: RsvpInput = {
      status: status!,
      ...(payload.guestToken ? { guestToken: payload.guestToken } : { name: form.name.trim(), email: form.email.trim(), ...(form.phone.trim() ? { phone: form.phone.trim() } : {}) }),
      ...(status === 'ACCEPTED' && rsvp.collectAttendingCount ? { attendingCount: Math.min(count, maxParty) } : {}),
      ...(rsvp.collectDietary && status !== 'DECLINED' && form.dietary.trim() ? { dietary: form.dietary.trim() } : {}),
      ...(rsvp.collectMessage && form.message.trim() ? { message: form.message.trim() } : {}),
    };
    if (isPreview || !onRsvp) {
      setDone('Preview only — this response was not saved.');
      setEditing(false);
      if (status !== 'DECLINED') setCelebrate((n) => n + 1);
      return;
    }
    setBusy(true);
    try {
      await onRsvp(input);
      setDone(status === 'DECLINED' ? messages.declined : messages.saved);
      setEditing(false);
      if (status !== 'DECLINED') setCelebrate((n) => n + 1);
    } catch (err) {
      const api = toApiError(err);
      setErrors({ ...api.fieldErrors, form: api.message });
    } finally {
      setBusy(false);
    }
  }

  return {
    rsvp, guest, isPreview, canAnswer, needsIdentity, maxParty,
    editing, startEditing: () => { setEditing(true); setDone(null); },
    status, setStatus: (s: RsvpChoice) => { setStatus(s); setErrors((e) => ({ ...e, status: '' })); },
    count, setCount, form, setField, errors, busy, done, celebrate, submit,
  };
}
