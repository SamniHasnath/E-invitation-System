import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { formatDate, formatMoney } from '../../utils/format';
import { ErrorPanel, PageHeader, Panel, StatCard } from '../../components/layout/DashboardParts';
import { FilterSelect, Pagination, SearchInput, SkeletonRows, TableShell, theadClass, thClass } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert } from '../../components/ui/Alert';
import { Toggle } from '../../components/ui/Fields';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';

const STATUS_STYLE: Record<string, string> = {
  SUCCEEDED: 'bg-success/10 text-success',
  FAILED: 'bg-danger/10 text-danger',
  REFUNDED: 'bg-beige text-cocoa-light',
};
const STATUS_LABEL: Record<string, string> = { SUCCEEDED: 'Paid', FAILED: 'Failed', REFUNDED: 'Refunded' };
const RANGES = [{ value: 'all', label: 'All time' }, { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }, { value: '90d', label: 'Last 90 days' }];

/**
 * Pay-to-publish overview: every payment customers made to publish a website,
 * revenue for the current filter, best-selling templates, and the on/off switch.
 */
export function AdminPaymentsPage() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [range, setRange] = useState('all');
  const [page, setPage] = useState(1);
  const [confirmSwitch, setConfirmSwitch] = useState<boolean | null>(null);
  const { data, error, loading, reload } = useFetch(
    () => adminApi.payments({ page, pageSize: 20, q: q || undefined, status: status || undefined, range }),
    [page, q, status, range],
  );
  const summary = data?.summary;
  const main = summary?.revenue.find((r) => r.currency === summary.currency);
  const other = summary?.revenue.filter((r) => r.currency !== summary.currency) ?? [];
  const reset = () => setPage(1);

  async function setEnabled(on: boolean) {
    try {
      await adminApi.updateSettings({ paymentsEnabled: on });
      toast(on ? 'Pay-to-publish turned on' : 'Pay-to-publish turned off — every template is now free to publish');
      await reload();
    } catch (e) {
      toast(toApiError(e).message);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Payments" title="Payments & revenue"
        description="Customers edit for free and pay once to publish their website. Every payment is listed here."
        actions={<Link to="/admin/templates" className="inline-flex h-12 items-center gap-2 rounded-full border border-beige bg-surface px-5 text-sm font-medium text-cocoa hover:border-gold"><Icon.Template className="h-4 w-4" /> Template prices</Link>} />

      <div className="mb-6"><Alert tone="info" title="Demo mode">The checkout is a demo: no payment gateway is connected and no real money is charged.</Alert></div>

      {summary && (
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-beige/80 bg-surface p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-cocoa">Pay-to-publish is {summary.paymentsEnabled ? 'on' : 'off'}</p>
            <p className="mt-0.5 text-sm text-muted">
              {summary.paymentsEnabled
                ? 'Customers pay each template’s price before their website goes live.'
                : 'Every template is free to publish. Prices are kept and apply again when you turn this back on.'}
            </p>
          </div>
          <Toggle label="Pay-to-publish" checked={summary.paymentsEnabled} onChange={(on) => setConfirmSwitch(on)} />
        </div>
      )}

      {error && <ErrorPanel message={error.message} onRetry={reload} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard index={0} loading={loading && !data} label={`Revenue · ${RANGES.find((r) => r.value === range)?.label.toLowerCase()}`}
          value={summary ? formatMoney(main?.amount ?? 0, summary.currency) : '—'}
          hint={other.length ? `+ ${other.map((o) => formatMoney(o.amount, o.currency)).join(', ')} in other currencies` : 'successful payments only'} icon={Icon.Chart} />
        <StatCard index={1} loading={loading && !data} label="Paid websites" value={main?.payments ?? 0} hint={main?.payments ? `average ${formatMoney(Math.round(main.amount / main.payments), summary!.currency)}` : 'no payments yet'} icon={MoreIcons.Globe} />
        <StatCard index={2} loading={loading && !data} label="Transactions" value={data?.total ?? 0} hint="matching your filters" icon={MoreIcons.Card} />
      </div>

      {summary && summary.topTemplates.length > 0 && (
        <div className="mt-6">
          <Panel title="Best-selling templates">
            <ul className="divide-y divide-beige/60">
              {summary.topTemplates.map((t) => (
                <li key={t.templateId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link to={`/admin/templates/${t.templateId}`} className="font-medium text-cocoa hover:text-gold-dark">{t.name}</Link>
                  <span className="text-muted">{t.payments} sold · <span className="font-medium text-cocoa">{formatMoney(t.amount, summary.currency)}</span></span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      <div className="mb-4 mt-8 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); reset(); }} placeholder="Reference, customer, template or address" label="Search payments" />
        <FilterSelect label="Status" value={status} onChange={(v) => { setStatus(v); reset(); }}
          options={[{ value: '', label: 'All' }, ...Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))]} />
        <FilterSelect label="Period" value={range} onChange={(v) => { setRange(v); reset(); }} options={RANGES} />
      </div>

      <TableShell footer={data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="payments" />}>
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className={theadClass}>
            <tr><th className={thClass}>Date</th><th className={thClass}>Customer</th><th className={thClass}>Website</th><th className={thClass}>Template</th><th className={thClass}>Card</th><th className={thClass}>Status</th><th className={`${thClass} text-right`}>Amount</th></tr>
          </thead>
          <tbody className="divide-y divide-beige/50">
            {loading && <SkeletonRows cols={7} />}
            {!loading && data?.items.length === 0 && <tr><td colSpan={7} className="px-5 py-14 text-center text-muted">No payments yet. They appear here when customers pay to publish.</td></tr>}
            {!loading && data?.items.map((p) => (
              <tr key={p.id} className="hover:bg-ivory/40">
                <td className="px-5 py-3 text-cocoa-light">{formatDate(p.createdAt)}<p className="font-mono text-[11px] text-muted">{p.reference}</p></td>
                <td className="px-5 py-3"><Link to={`/admin/customers/${p.customer.id}`} className="font-medium text-cocoa hover:text-gold-dark">{p.customer.name}</Link><p className="text-xs text-muted">{p.customer.email}</p></td>
                <td className="px-5 py-3">
                  {p.invitation ? (
                    <>
                      <p className="text-cocoa">{p.invitation.event.title}</p>
                      <p className="flex items-center gap-2 font-mono text-xs text-muted">/invite/{p.invitation.slug} <StatusBadge kind="invitation" status={p.invitation.status} /></p>
                    </>
                  ) : <span className="text-muted">Website deleted</span>}
                </td>
                <td className="px-5 py-3 text-cocoa-light">{p.template.name}<p className="text-xs text-muted">{p.template.category?.name}</p></td>
                <td className="px-5 py-3 text-cocoa-light">{p.cardLast4 ? `•••• ${p.cardLast4}` : '—'}<p className="text-xs text-muted">{p.method === 'DEMO_CARD' ? 'Demo card' : p.method}</p></td>
                <td className="px-5 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[p.status] ?? ''}`}>{STATUS_LABEL[p.status] ?? p.status}</span></td>
                <td className="px-5 py-3 text-right font-heading text-base font-semibold text-cocoa">{formatMoney(p.amount, p.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>

      <ConfirmDialog open={confirmSwitch !== null} onClose={() => setConfirmSwitch(null)} tone={confirmSwitch ? undefined : 'danger'}
        title={confirmSwitch ? 'Turn pay-to-publish on?' : 'Turn pay-to-publish off?'}
        confirmLabel={confirmSwitch ? 'Turn on' : 'Turn off'}
        message={confirmSwitch
          ? 'Customers will have to pay each template’s price before publishing. Websites that are already live stay live.'
          : 'Every template becomes free to publish immediately. Customers who haven’t paid yet can publish without paying.'}
        onConfirm={async () => { if (confirmSwitch !== null) await setEnabled(confirmSwitch); }} />
    </>
  );
}
