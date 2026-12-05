import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, Panel } from '../../components/layout/DashboardParts';
import { Badge } from '../../components/ui/Badge';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { formatDate, initials } from '../../utils/format';

export function AdminCustomerDetailPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { data: c, error, loading, reload } = useFetch(() => adminApi.customer(id), [id]);
  const [confirm, setConfirm] = useState(false);

  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  if (loading || !c) return <div className="h-64 animate-pulse rounded-2xl bg-beige/40" />;

  return (
    <>
      <Link to="/admin/customers" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> Customers</Link>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand font-heading font-semibold text-lg text-on-brand">{initials(c.name)}</span>
          <div>
            <h1 className="font-heading font-semibold text-2xl text-cocoa">{c.name}</h1>
            <p className="text-sm text-muted">{c.email}</p>
          </div>
        </div>
        <Button variant={c.isActive ? 'secondary' : 'primary'} onClick={() => setConfirm(true)}>{c.isActive ? 'Disable account' : 'Enable account'}</Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Account">
          <dl className="space-y-3 text-sm">
            {[
              ['Status', <Badge key="s" tone={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Active' : 'Disabled'}</Badge>],
              ['Email', <Badge key="e" tone={c.emailVerified ? 'success' : 'warning'}>{c.emailVerified ? 'Verified' : 'Unverified'}</Badge>],
              ['Joined', formatDate(c.createdAt)],
              ['Last sign-in', c.lastLoginAt ? formatDate(c.lastLoginAt) : 'Never'],
              ['Active sessions', c.activeSessions],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex items-center justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-cocoa">{v}</dd></div>
            ))}
          </dl>
        </Panel>
        <div className="space-y-6 lg:col-span-2">
          <Panel title={`Events & invitation websites (${c.events.length})`}>
            {c.events.length === 0 ? (
              <p className="text-sm text-muted">This customer hasn’t created an event yet.</p>
            ) : (
              <ul className="divide-y divide-beige/60">
                {c.events.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-cocoa">{e.title}</p>
                      <p className="text-xs text-muted">{[e.eventType, formatDate(e.eventDate), `${e._count.guests} guests`].filter(Boolean).join(' · ')}</p>
                      {e.invitation && <p className="mt-0.5 font-mono text-[11px] text-cocoa-light">/invite/{e.invitation.slug} · {e.invitation.template.name} · {e.invitation.viewCount} views</p>}
                    </div>
                    <div className="flex gap-2">
                      <StatusBadge kind="event" status={e.status} />
                      {e.invitation ? <StatusBadge kind="invitation" status={e.invitation.status} /> : <Badge>No website</Badge>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-xs text-muted">Guest lists and responses are private to the customer and aren’t shown to admins.</p>
          </Panel>
          <Panel title={`Request history (${c.templateRequests.length})`}>
            {c.templateRequests.length === 0 ? <p className="text-sm text-muted">No template requests yet.</p> : (
              <ul className="divide-y divide-beige/60">
                {c.templateRequests.map((r) => (
                  <li key={r.id}>
                    <Link to={`/admin/requests/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-gold-dark">
                      <div><p className="font-medium text-cocoa">{r.eventTitle}</p><p className="text-xs text-muted">{r.template.name} · {formatDate(r.createdAt)}</p></div>
                      <StatusBadge kind="request" status={r.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tone={c.isActive ? 'danger' : 'default'}
        title={c.isActive ? 'Disable this account?' : 'Enable this account?'}
        confirmLabel={c.isActive ? 'Disable' : 'Enable'}
        message={c.isActive ? <><strong>{c.name}</strong> will be signed out on every device and won’t be able to sign in until you enable the account again.</> : <><strong>{c.name}</strong> will be able to sign in again.</>}
        onConfirm={async () => {
          await adminApi.setCustomerActive(c.id, !c.isActive);
          toast(c.isActive ? 'Account disabled' : 'Account enabled');
          reload();
        }}
      />
    </>
  );
}
