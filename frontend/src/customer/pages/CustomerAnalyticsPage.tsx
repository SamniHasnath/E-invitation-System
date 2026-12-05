import { useState } from 'react';
import { Link } from 'react-router-dom';
import { customerApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { formatDate } from '../../utils/format';
import { ErrorPanel, PageHeader, Panel, StatCard } from '../../components/layout/DashboardParts';
import { FilterSelect, TableShell, theadClass, thClass } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Icon } from '../../components/ui/Icons';
import { DailyStackedBars, RsvpDonut, StackedRows } from '../../components/charts/Charts';
import { RSVP_LABELS, type RsvpStatus } from '../../types/domain';

/** RSVP analytics from real guest data, filterable by event, group and status. */
export function CustomerAnalyticsPage() {
  const events = useFetch(() => customerApi.events());
  const [eventId, setEventId] = useState('');
  const [group, setGroup] = useState('');
  const [status, setStatus] = useState('');
  const { data, error, loading, reload } = useFetch(() => customerApi.analytics(eventId || undefined), [eventId]);
  const guests = useFetch(() => (eventId ? customerApi.guests(eventId) : Promise.resolve([])), [eventId]);
  const t = data?.totals;
  const tableGuests = (guests.data ?? []).filter((g) => (!status || g.rsvpStatus === status) && (!group || (g.groupName ?? 'No group') === group));

  return (
    <>
      <PageHeader eyebrow="RSVP analytics" title="Responses & attendance" description="Live numbers from your guest lists and RSVP submissions." />
      <div className="mb-6 flex flex-wrap gap-2">
        <FilterSelect label="Event" value={eventId} onChange={(v) => { setEventId(v); setGroup(''); }} options={[{ value: '', label: 'All events' }, ...(events.data ?? []).map((e) => ({ value: e.id, label: e.title }))]} />
        {eventId && <FilterSelect label="Group" value={group} onChange={setGroup} options={[{ value: '', label: 'All groups' }, ...(data?.groups ?? []).map((g) => ({ value: g.group, label: g.group }))]} />}
        {eventId && <FilterSelect label="RSVP status" value={status} onChange={setStatus} options={[{ value: '', label: 'All responses' }, ...(Object.keys(RSVP_LABELS) as RsvpStatus[]).map((s) => ({ value: s, label: RSVP_LABELS[s] }))]} />}
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={loading} label="Total guests" value={t?.totalGuests ?? 0} hint={`${t?.invited ?? 0} invited · ${t?.opened ?? 0} opened`} icon={Icon.Guests} />
        <StatCard index={1} loading={loading} label="Expected attendance" value={t?.expectedAttendees ?? 0} hint={`${t?.byStatus.ACCEPTED ?? 0} accepted invitations`} icon={Icon.Check} />
        <StatCard index={2} loading={loading} label="Response rate" value={`${t?.responseRate ?? 0}%`} hint={`${t?.responded ?? 0} of ${t?.totalGuests ?? 0} replied`} icon={Icon.Chart} />
        <StatCard index={3} loading={loading} label="Awaiting reply" value={t?.byStatus.PENDING ?? 0} hint={`${t?.views ?? 0} website views`} icon={Icon.Clock} />
      </div>

      {data && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Panel title="Response distribution"><RsvpDonut byStatus={data.totals.byStatus} /></Panel>
          <Panel title={eventId ? 'By guest group' : 'By event'}>
            <StackedRows rows={eventId ? data.groups.filter((g) => !group || g.group === group).map((g) => ({ label: g.group, byStatus: g.byStatus })) : data.events.map((e) => ({ label: e.title, byStatus: e.byStatus }))} />
          </Panel>
          <Panel title="Response trend (last 30 days)" className="lg:col-span-2"><DailyStackedBars rows={data.trend} /></Panel>
        </div>
      )}

      {!eventId && data && (
        <div className="mt-8">
          <TableShell>
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className={theadClass}><tr><th className={thClass}>Event</th><th className={thClass}>Website</th><th className={thClass}>Guests</th><th className={thClass}>Attending</th><th className={thClass}>Declined</th><th className={thClass}>Pending</th><th className={thClass}>Rate</th></tr></thead>
              <tbody className="divide-y divide-beige/50">
                {data.events.map((e) => (
                  <tr key={e.id} className="hover:bg-ivory/40">
                    <td className="px-5 py-3"><button className="font-medium text-cocoa hover:text-gold-dark" onClick={() => setEventId(e.id)}>{e.title}</button><p className="text-xs text-muted">{formatDate(e.eventDate)}</p></td>
                    <td className="px-5 py-3">{e.invitationStatus ? <StatusBadge kind="invitation" status={e.invitationStatus} /> : '—'}</td>
                    <td className="px-5 py-3">{e.totalGuests}</td><td className="px-5 py-3">{e.expectedAttendees}</td><td className="px-5 py-3">{e.byStatus.DECLINED}</td><td className="px-5 py-3">{e.byStatus.PENDING}</td><td className="px-5 py-3">{e.responseRate}%</td>
                  </tr>
                ))}
                {!data.events.length && <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No events yet.</td></tr>}
              </tbody>
            </table>
          </TableShell>
        </div>
      )}

      {eventId && (
        <div className="mt-8">
          <Panel title={`Guest responses (${tableGuests.length})`} action={<Link to={`/customer/events/${eventId}?tab=guests`} className="text-sm text-gold-dark">Manage guests <Icon.Chevron className="inline h-3 w-3" /></Link>}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="py-2 font-medium">Guest</th><th className="py-2 font-medium">Group</th><th className="py-2 font-medium">Response</th><th className="py-2 font-medium">Attending</th><th className="py-2 font-medium">Dietary</th></tr></thead>
                <tbody className="divide-y divide-beige/50">
                  {tableGuests.map((g) => (
                    <tr key={g.id}><td className="py-2.5 font-medium text-cocoa">{g.name}</td><td className="py-2.5 text-cocoa-light">{g.groupName ?? '—'}</td><td className="py-2.5"><StatusBadge kind="rsvp" status={g.rsvpStatus} /></td><td className="py-2.5">{g.attendingCount ?? '—'}</td><td className="py-2.5 text-xs text-muted">{g.dietary ?? '—'}</td></tr>
                  ))}
                  {!tableGuests.length && <tr><td colSpan={5} className="py-8 text-center text-muted">No guests match.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
