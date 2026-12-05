import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, PageHeader, Panel } from '../../components/layout/DashboardParts';
import { TextField } from '../../components/ui/TextField';
import { Toggle } from '../../components/ui/Fields';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { useToast } from '../../components/ui/Toast';
import type { PlatformSettings } from '../../types/domain';

export function AdminSettingsPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => adminApi.settings());
  const [form, setForm] = useState<PlatformSettings | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setForm(data); }, [data]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      setForm(await adminApi.updateSettings({ ...form, maxGuestsPerEvent: Number(form.maxGuestsPerEvent), maxEventsPerCustomer: Number(form.maxEventsPerCustomer) }));
      toast('Settings saved');
    } catch (err) {
      const a = toApiError(err);
      setErrors(a.fieldErrors);
      setFormError(a.message);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  if (loading || !form) return <div className="h-64 animate-pulse rounded-2xl bg-beige/40" />;

  return (
    <>
      <PageHeader eyebrow="Admin console" title="System settings" description="Platform-wide options. Changes apply immediately." />
      <form noValidate onSubmit={submit} className="max-w-3xl space-y-6">
        {formError && <Alert tone="error">{formError}</Alert>}
        <Panel title="General">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Platform name" value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} error={errors.siteName} />
            <TextField label="Support email" type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} error={errors.supportEmail} />
          </div>
        </Panel>
        <Panel title="Registration">
          <label className="flex items-start gap-4">
            <Toggle label="Allow new customer registrations" checked={form.allowRegistration} onChange={(v) => setForm({ ...form, allowRegistration: v })} />
            <span>
              <span className="block text-sm font-medium text-cocoa">Allow new customer registrations</span>
              <span className="block text-sm text-muted">When off, the sign-up page shows a “registrations paused” message. Existing customers can still sign in.</span>
            </span>
          </label>
        </Panel>
        <Panel title="Limits">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Max guests per event" type="number" min={1} max={5000} value={String(form.maxGuestsPerEvent)} onChange={(e) => setForm({ ...form, maxGuestsPerEvent: Number(e.target.value) })} error={errors.maxGuestsPerEvent} />
            <TextField label="Max events per customer" type="number" min={1} max={500} value={String(form.maxEventsPerCustomer)} onChange={(e) => setForm({ ...form, maxEventsPerCustomer: Number(e.target.value) })} error={errors.maxEventsPerCustomer} />
          </div>
        </Panel>
        <Panel title="Payments">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Currency" value={form.currency ?? ''} maxLength={3} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })} error={errors.currency}
              hint="3-letter code for template prices, e.g. LKR, INR, USD. Set each template's price in the template builder." />
          </div>
          <label className="mt-4 flex items-start gap-4">
            <Toggle label="Pay-to-publish" checked={form.paymentsEnabled ?? true} onChange={(v) => setForm({ ...form, paymentsEnabled: v })} />
            <span>
              <span className="block text-sm font-medium text-cocoa">Customers pay to publish</span>
              <span className="block text-sm text-muted">When off, every template is free to publish. Template prices are kept for when you turn it back on.</span>
            </span>
          </label>
          <p className="mt-3 text-sm text-muted">Payments are in <strong>demo mode</strong>: customers see a checkout before publishing, but no real money is charged. See all payments on the <Link to="/admin/payments" className="font-medium text-gold-dark underline-offset-4 hover:underline">Payments</Link> page.</p>
        </Panel>
        <Button type="submit" loading={busy}>Save settings</Button>
      </form>
    </>
  );
}
