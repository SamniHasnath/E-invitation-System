import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi, type AdminInvitationRow } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { formatDate } from '../../utils/format';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { FilterSelect, Pagination, SearchInput, SkeletonRows, TableShell, theadClass, thClass } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert } from '../../components/ui/Alert';
import { MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { RSVP_SERIES } from '../../components/charts/Charts';
import { EVENT_STATUS_LABELS, INVITATION_STATUS_LABELS, type EventStatus, type InvitationStatus } from '../../types/domain';

const eventStatusOptions = [{ value: '', label: 'All statuses' }, ...(Object.keys(EVENT_STATUS_LABELS) as EventStatus[]).map((s) => ({ value: s, label: EVENT_STATUS_LABELS[s] }))];

export function AdminEventsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(() => adminApi.events({ page, pageSize: 20, q: q || undefined, status: status || undefined }), [page, q, status]);
  return (
    <>
      <PageHeader eyebrow="Events" title="All events" description="Every customer event on the platform, with its invitation website status." />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Event or customer" label="Search events" />
        <FilterSelect label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={eventStatusOptions} />
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <TableShell footer={data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="events" />}>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className={theadClass}><tr><th className={thClass}>Event</th><th className={thClass}>Customer</th><th className={thClass}>Date</th><th className={thClass}>Status</th><th className={thClass}>Website</th><th className={thClass}>Guests</th></tr></thead>
          <tbody className="divide-y divide-beige/50">
            {loading && <SkeletonRows cols={6} />}
            {!loading && data?.items.length === 0 && <tr><td colSpan={6} className="px-5 py-14 text-center text-muted">No events found.</td></tr>}
            {!loading && data?.items.map((e) => (
              <tr key={e.id} className="hover:bg-ivory/40">
                <td className="px-5 py-3"><p className="font-medium text-cocoa">{e.title}</p><p className="text-xs text-muted">{[e.eventType, e.venue].filter(Boolean).join(' · ')}</p></td>
                <td className="px-5 py-3"><Link to={`/admin/customers/${e.owner.id}`} className="text-cocoa hover:text-gold-dark">{e.owner.name}</Link><p className="text-xs text-muted">{e.owner.email}</p></td>
                <td className="px-5 py-3 text-cocoa-light">{formatDate(e.eventDate)}</td>
                <td className="px-5 py-3"><StatusBadge kind="event" status={e.status} /></td>
                <td className="px-5 py-3">{e.invitation ? <><StatusBadge kind="invitation" status={e.invitation.status} /><p className="text-xs text-muted">{e.invitation.template.name} · {e.invitation.viewCount} views</p></> : <span className="text-xs text-muted">Not created</span>}</td>
                <td className="px-5 py-3 text-cocoa-light">{e._count.guests}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </>
  );
}

export function AdminInvitationsPage() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [unpublish, setUnpublish] = useState<AdminInvitationRow | null>(null);
  const { data, error, loading, reload } = useFetch(() => adminApi.invitations({ page, pageSize: 20, q: q || undefined, status: status || undefined }), [page, q, status]);
  return (
    <>
      <PageHeader eyebrow="Invitations" title="Invitation websites" description="Customer instances of your templates. Each is independent: its own content, guests and RSVPs." />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Address, event or customer" label="Search invitations" />
        <FilterSelect label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: '', label: 'All' }, ...(Object.keys(INVITATION_STATUS_LABELS) as InvitationStatus[]).map((s) => ({ value: s, label: INVITATION_STATUS_LABELS[s] }))]} />
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <TableShell footer={data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="invitations" />}>
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className={theadClass}><tr><th className={thClass}>Website</th><th className={thClass}>Event</th><th className={thClass}>Template</th><th className={thClass}>Status</th><th className={thClass}>Views</th><th className={thClass}>Guests</th><th className={`${thClass} text-right`}>Actions</th></tr></thead>
          <tbody className="divide-y divide-beige/50">
            {loading && <SkeletonRows cols={7} />}
            {!loading && data?.items.length === 0 && <tr><td colSpan={7} className="px-5 py-14 text-center text-muted">No invitation websites yet.</td></tr>}
            {!loading && data?.items.map((i) => (
              <tr key={i.id} className="hover:bg-ivory/40">
                <td className="px-5 py-3 font-mono text-xs text-cocoa">/invite/{i.slug}<p className="font-sans text-muted">{i.publishedAt ? `Published ${formatDate(i.publishedAt)}` : 'Never published'}</p></td>
                <td className="px-5 py-3"><p className="font-medium text-cocoa">{i.event.title}</p><Link to={`/admin/customers/${i.event.owner.id}`} className="text-xs text-muted hover:text-gold-dark">{i.event.owner.name}</Link></td>
                <td className="px-5 py-3 text-cocoa-light">{i.template.name}<p className="text-xs text-muted">{i.template.category?.name}</p></td>
                <td className="px-5 py-3"><StatusBadge kind="invitation" status={i.status} /></td>
                <td className="px-5 py-3 text-cocoa-light">{i.viewCount}</td>
                <td className="px-5 py-3 text-cocoa-light">{i.event._count.guests}</td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-1">
                    {i.status === 'PUBLISHED' && (
                      <>
                        <a href={`/invite/${i.slug}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-muted hover:bg-beige/50 hover:text-cocoa" aria-label="Open website" title="Open website"><MoreIcons.External className="h-4 w-4" /></a>
                        <button onClick={() => setUnpublish(i)} className="rounded-full border border-beige px-3 py-1 text-xs text-cocoa-light hover:border-danger hover:text-danger">Take offline</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
      <ConfirmDialog open={!!unpublish} onClose={() => setUnpublish(null)} tone="danger" title="Take this website offline?" confirmLabel="Take offline"
        message={<>Guests won’t be able to open <strong>/invite/{unpublish?.slug}</strong> until the customer publishes it again. Use this for moderation only.</>}
        onConfirm={async () => { await adminApi.unpublishInvitation(unpublish!.id); toast('Website taken offline'); await reload(); }} />
    </>
  );
}

export function AdminGuestsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useFetch(() => adminApi.guests({ page, pageSize: 20, q: q || undefined, status: status || undefined }), [page, q, status]);
  return (
    <>
      <PageHeader eyebrow="Guest management" title="Guests by event" description="Guest-list sizes and RSVP progress for every event." />
      <div className="mb-4"><Alert tone="info" title="Guest privacy">Names, emails and messages belong to each host and are only visible in their own portal. Admins see aggregated numbers.</Alert></div>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Event or host" label="Search events" />
        <FilterSelect label="Event status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={eventStatusOptions} />
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <TableShell footer={data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="events" />}>
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className={theadClass}><tr><th className={thClass}>Event</th><th className={thClass}>Guests</th>{RSVP_SERIES.map((s) => <th key={s.key} className={thClass}>{s.label}</th>)}<th className={thClass}>Expected</th><th className={thClass}>Replied</th></tr></thead>
          <tbody className="divide-y divide-beige/50">
            {loading && <SkeletonRows cols={8} />}
            {!loading && data?.items.length === 0 && <tr><td colSpan={8} className="px-5 py-14 text-center text-muted">No events found.</td></tr>}
            {!loading && data?.items.map((e) => (
              <tr key={e.id} className="hover:bg-ivory/40">
                <td className="px-5 py-3"><p className="font-medium text-cocoa">{e.title}</p><p className="text-xs text-muted">{e.owner.name} · {formatDate(e.eventDate)}</p></td>
                <td className="px-5 py-3 font-medium text-cocoa">{e.totalGuests}</td>
                {RSVP_SERIES.map((s) => <td key={s.key} className="px-5 py-3 tabular-nums text-cocoa-light">{e.byStatus[s.key]}</td>)}
                <td className="px-5 py-3 text-cocoa-light">{e.expectedAttendees}</td>
                <td className="px-5 py-3"><div className="flex items-center gap-2"><div className="h-1.5 w-16 overflow-hidden rounded-full bg-beige/60"><div className="h-full rounded-full" style={{ width: `${e.responseRate}%`, background: 'var(--color-viz-series)' }} /></div><span className="text-xs text-muted">{e.responseRate}%</span></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </>
  );
}
