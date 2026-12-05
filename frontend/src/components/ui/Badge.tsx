import type { ReactNode } from 'react';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'gold';
const TONES: Record<Tone, string> = {
  neutral: 'bg-beige/60 text-cocoa-light',
  success: 'bg-success/10 text-success',
  warning: 'bg-gold/15 text-gold-dark',
  danger: 'bg-rose/15 text-rose-dark',
  gold: 'bg-brand text-on-brand',
};

export const Badge = ({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
);

const TONE_BY_STATUS: Record<string, Tone> = {
  // RSVP
  ACCEPTED: 'success', DECLINED: 'danger', MAYBE: 'warning', PENDING: 'neutral',
  // template
  DRAFT: 'neutral', PUBLISHED: 'success', INACTIVE: 'warning', ARCHIVED: 'neutral',
  // request
  NEEDS_INFORMATION: 'warning', APPROVED: 'success', REJECTED: 'danger', CANCELLED: 'neutral',
  // event / invitation
  ACTIVE: 'success', COMPLETED: 'neutral', UNPUBLISHED: 'warning',
  // guest invitation
  NOT_SENT: 'neutral', SENT: 'gold', VIEWED: 'warning', RESPONDED: 'success',
};
/** Request PENDING is "awaiting action" (gold); RSVP PENDING stays neutral. */
export const statusTone = (s: string, kind?: 'request'): Tone => (kind === 'request' && s === 'PENDING' ? 'gold' : TONE_BY_STATUS[s] ?? 'neutral');
