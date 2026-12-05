import { useState, type FormEvent } from 'react';
import { customerApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { Alert } from '../../components/ui/Alert';
import { formatMoney } from '../../utils/format';
import type { InvitationDetail } from '../../types/domain';

const formatCard = (v: string) => v.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

/**
 * DEMO checkout shown when a customer publishes an unpaid website.
 * Nothing is charged: the backend validates the card format, records a demo
 * payment for the template price and publishes the website.
 */
export function CheckoutModal({ invitation, open, onClose, onPaid }: {
  invitation: InvitationDetail; open: boolean; onClose: () => void; onPaid: (next: InvitationDetail) => void;
}) {
  const { price, currency } = invitation.payment;
  const [card, setCard] = useState({ cardName: '', cardNumber: '', expiry: '', cvc: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      onPaid(await customerApi.payInvitation(invitation.id, card));
      setCard({ cardName: '', cardNumber: '', expiry: '', cvc: '' });
    } catch (err) {
      const api = toApiError(err);
      setErrors(api.fieldErrors);
      setFormError(api.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={busy ? () => undefined : onClose} title="Pay & publish your website"
      description="You only pay once, when you publish. You can keep editing afterwards at no extra cost.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div className="rounded-2xl bg-ivory p-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gold-dark">{invitation.template.category?.name ?? 'Template'}</p>
              <p className="font-heading text-lg font-semibold text-cocoa">{invitation.template.name}</p>
              <p className="mt-1 text-xs text-muted">Invitation website · /invite/{invitation.slug}</p>
            </div>
            <div className="text-right">
              <p className="font-heading text-2xl font-semibold text-cocoa">{formatMoney(price, currency)}</p>
              <p className="text-xs text-muted">one-time</p>
            </div>
          </div>
          <ul className="mt-3 grid gap-1 text-xs text-muted sm:grid-cols-2">
            <li>✓ Your own public website link</li>
            <li>✓ Unlimited edits after publishing</li>
            <li>✓ Online RSVPs and guest management</li>
            <li>✓ Mobile-friendly for every guest</li>
          </ul>
        </div>

        <Alert tone="info" title="Demo payment">No real money is charged. Use test card <strong>4242 4242 4242 4242</strong>, any future expiry and any 3-digit code. Card 4000 0000 0000 0002 shows a declined payment.</Alert>
        {formError && <Alert tone="error">{formError}</Alert>}

        <TextField label="Name on card" autoComplete="cc-name" value={card.cardName} onChange={(e) => setCard({ ...card, cardName: e.target.value })} error={errors.cardName} required />
        <TextField label="Card number" inputMode="numeric" autoComplete="cc-number" placeholder="4242 4242 4242 4242" value={card.cardNumber}
          onChange={(e) => setCard({ ...card, cardNumber: formatCard(e.target.value) })} error={errors.cardNumber} required />
        <div className="grid grid-cols-2 gap-4">
          <TextField label="Expiry (MM/YY)" inputMode="numeric" autoComplete="cc-exp" placeholder="12/29" value={card.expiry}
            onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} error={errors.expiry} required />
          <TextField label="Security code" inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={4} value={card.cvc}
            onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '') })} error={errors.cvc} required />
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={busy}>Keep editing</Button>
          <Button type="submit" loading={busy} loadingText="Processing…">Pay {formatMoney(price, currency)} & publish</Button>
        </div>
      </form>
    </Modal>
  );
}
