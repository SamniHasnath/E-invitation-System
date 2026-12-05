import { Link } from 'react-router-dom';
import { customerApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { formatDate } from '../../utils/format';
import { relative } from '../../utils/dates';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { buttonClasses } from '../../components/ui/Button';
import { EmptyState, TableShell, theadClass, thClass } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Icon } from '../../components/ui/Icons';

export function EventsListPage() {
  const { data, error, loading, reload } = useFetch(() => customerApi.events());
  return (
    <>
      <PageHeader eyebrow="My events" title="Events" description="Each template you customise becomes an event with its own invitation website, guest list and RSVPs."
        actions={<Link to="/customer/templates" className={buttonClasses('primary')}><Icon.Plus className="h-4 w-4" /> New from a template</Link>} />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      {!loading && !data?.length ? (
        <EmptyState icon={<Icon.Calendar />} title="No events yet" action={<Link to="/customer/templates" className={buttonClasses('primary')}>Browse templates</Link>}>
          Choose a template and click Customize design to create your event and website.
        </EmptyState>
      ) : (
        <TableShell>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className={theadClass}><tr><th className={thClass}>Event</th><th className={thClass}>Date</th><th className={thClass}>Status</th><th className={thClass}>Website</th><th className={thClass}>Guests</th></tr></thead>
            <tbody className="divide-y divide-beige/50">
              {loading && <tr><td colSpan={5} className="px-5 py-4"><div className="h-5 animate-pulse rounded bg-beige/40" /></td></tr>}
              {data?.map((e) => (
                <tr key={e.id} className="hover:bg-ivory/40">
                  <td className="px-5 py-3"><Link to={`/customer/events/${e.id}`} className="font-medium text-cocoa hover:text-gold-dark">{e.title}</Link><p className="text-xs text-muted">{[e.eventType, e.venue].filter(Boolean).join(' · ')}</p></td>
                  <td className="px-5 py-3 text-cocoa-light">{formatDate(e.eventDate)}<p className="text-xs text-muted">{e.eventDate ? relative(e.eventDate) : ''}</p></td>
                  <td className="px-5 py-3"><StatusBadge kind="event" status={e.status} /></td>
                  <td className="px-5 py-3">{e.invitation ? <Link to={`/customer/invitations/${e.invitation.id}/edit`} className="inline-flex items-center gap-2"><StatusBadge kind="invitation" status={e.invitation.status} /><span className="text-xs text-muted">{e.invitation.viewCount} views</span></Link> : <span className="text-xs text-muted">—</span>}</td>
                  <td className="px-5 py-3 text-cocoa-light">{e.guestCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableShell>
      )}
    </>
  );
}
