import { useState, type FormEvent } from 'react';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { toApiError } from '../../services/api/errors';
import { relative } from '../../utils/dates';
import { initials } from '../../utils/format';
import { REQUEST_STATUS_LABELS, type Activity } from '../../types/domain';

function describe(a: Activity, viewer: 'ADMIN' | 'CUSTOMER') {
  const who = a.actorRole === viewer ? 'You' : a.actorRole === 'ADMIN' ? `${a.actorName} (InviteAura team)` : a.actorName;
  switch (a.type) {
    case 'SUBMITTED':
      return `${who} submitted the request`;
    case 'UPDATED':
      return `${who} updated the details`;
    case 'STATUS_CHANGED':
      return `${who} changed the status to “${a.status ? REQUEST_STATUS_LABELS[a.status] : ''}”`;
    case 'NOTE':
      return `${who} added an internal note`;
    default:
      return who;
  }
}

interface Props {
  activities: Activity[];
  viewer: 'ADMIN' | 'CUSTOMER';
  onSend?: (message: string) => Promise<unknown>;
  placeholder?: string;
  sendLabel?: string;
  disabled?: boolean;
}

/** Shared customer ⇄ design-team conversation and status history. */
export function ActivityTimeline({ activities, viewer, onSend, placeholder = 'Write a message…', sendLabel = 'Send message', disabled }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return setError('Please write a message.');
    setBusy(true);
    setError(null);
    try {
      await onSend?.(text.trim());
      setText('');
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <ol className="space-y-4">
        {activities.length === 0 && <li className="text-sm text-muted">No activity yet.</li>}
        {activities.map((a) => {
          const mine = a.actorRole === viewer;
          const isMsg = a.type === 'MESSAGE' || (a.message && a.type !== 'UPDATED');
          return (
            <li key={a.id} className="flex gap-3">
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${a.actorRole === 'ADMIN' ? 'bg-brand text-on-brand' : 'bg-beige text-cocoa'}`}>
                {a.actorRole === 'ADMIN' ? 'IA' : initials(a.actorName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-cocoa-light">
                  <span className="font-medium text-cocoa">{describe(a, viewer)}</span> <span className="text-xs text-muted">· {relative(a.createdAt)}</span>
                </p>
                {isMsg && a.message && (
                  <p className={`mt-1.5 whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${a.isInternal ? 'border border-dashed border-gold/60 bg-gold/5 text-cocoa' : mine ? 'bg-brand/10 text-cocoa' : 'border border-beige bg-surface text-cocoa'}`}>
                    {a.isInternal && <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-gold-dark">Internal — not visible to the customer</span>}
                    {a.message}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {onSend && !disabled && (
        <form onSubmit={submit} noValidate className="space-y-3 border-t border-beige/70 pt-4">
          <label htmlFor="activity-msg" className="sr-only">Message</label>
          <textarea id="activity-msg" value={text} maxLength={1000} onChange={(e) => { setText(e.target.value); setError(null); }} placeholder={placeholder}
            className="min-h-[90px] w-full rounded-xl border border-beige bg-surface px-4 py-3 text-[15px] text-cocoa outline-none placeholder:text-muted/60 focus:border-gold focus:ring-4 focus:ring-gold/15" />
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex justify-end"><Button type="submit" loading={busy}>{sendLabel}</Button></div>
        </form>
      )}
    </div>
  );
}
