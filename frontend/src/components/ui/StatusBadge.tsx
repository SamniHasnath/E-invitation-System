import { Badge, statusTone } from './Badge';
import {
  EVENT_STATUS_LABELS, GUEST_INVITE_LABELS, INVITATION_STATUS_LABELS, REQUEST_STATUS_LABELS, RSVP_LABELS, TEMPLATE_STATUS_LABELS,
} from '../../types/domain';

const LABELS = {
  request: REQUEST_STATUS_LABELS,
  template: TEMPLATE_STATUS_LABELS,
  event: EVENT_STATUS_LABELS,
  invitation: INVITATION_STATUS_LABELS,
  rsvp: RSVP_LABELS,
  guest: GUEST_INVITE_LABELS,
} as const;

/** Consistent status pill: text label + tone (never colour alone). */
export function StatusBadge({ kind, status }: { kind: keyof typeof LABELS; status: string }) {
  const label = (LABELS[kind] as Record<string, string>)[status] ?? status;
  return <Badge tone={statusTone(status, kind === 'request' ? 'request' : undefined)}>{label}</Badge>;
}
