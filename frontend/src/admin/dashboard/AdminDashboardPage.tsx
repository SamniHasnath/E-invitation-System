import { Link } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { firstName, formatDate, formatMoney, greeting } from '../../utils/format';
import { ErrorPanel, PageHeader, Panel, StatCard } from '../../components/layout/DashboardParts';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { buttonClasses } from '../../components/ui/Button';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { BarList, DailyColumns, DailyStackedBars, RsvpDonut } from '../../components/charts/Charts';
import { TEMPLATE_STATUS_LABELS, type TemplateStatus } from '../../types/domain';

export function AdminDashboardPage() {
  const { data, error, loading, reload } = useFetch(() => adminApi.dashboard());
  const s = data?.stats;

  return (
    <>
      <PageHeader eyebrow="Admin console" title={`${greeting()}, ${firstName(data?.admin.name ?? '')}`} description="Templates and every invitation website on the platform."
        actions={<><Link to="/admin/invitations" className={buttonClasses('secondary')}>All websites</Link><Link to="/admin/templates/new" className={buttonClasses('primary')}><Icon.Plus className="h-4 w-4" /> New template</Link></>} />
      {error && <div className="mb-6"><ErrorPanel message={error.message} onRetry={reload} /></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} loading={loading} label="Revenue (demo)" value={s ? formatMoney(s.revenue.total, s.revenue.currency) : '—'} hint={s ? `${s.revenue.payments} payments · ${formatMoney(s.revenue.last30d, s.revenue.currency)} in 30 days` : ''} icon={Icon.Chart} />
        <StatCard index={1} loading={loading} label="Active invitation websites" value={s?.invitations.active ?? 0} hint={`${s?.invitations.byStatus.DRAFT ?? 0} drafts · ${s?.invitations.byStatus.UNPUBLISHED ?? 0} offline`} icon={MoreIcons.Globe} />
        <StatCard index={2} loading={loading} label="Customers" value={s?.customers ?? 0} hint={`${s?.newCustomers30d ?? 0} new in 30 days · ${s?.activeCustomers ?? 0} active`} icon={Icon.Users} />
        <StatCard index={3} loading={loading} label="Guest responses" value={s?.rsvp.responded ?? 0} hint={`${s?.rsvp.responseRate ?? 0}% of ${s?.rsvp.totalGuests ?? 0} guests`} icon={Icon.Check} />
        <StatCard index={4} loading={loading} label="Templates" value={s?.templates.total ?? 0} hint={`${s?.templates.byStatus.PUBLISHED ?? 0} published · ${s?.templates.byStatus.DRAFT ?? 0} drafts`} icon={Icon.Template} />
        <StatCard index={5} loading={loading} label="Websites created" value={s?.invitations.total ?? 0} hint={`${s?.invitations.byStatus.DRAFT ?? 0} still being edited`} icon={MoreIcons.Edit} />
        <StatCard index={6} loading={loading} label="Events" value={s?.events.total ?? 0} hint={`${s?.events.upcoming30d ?? 0} in the next 30 days`} icon={Icon.Calendar} />
        <StatCard index={7} loading={loading} label="Expected attendees" value={s?.rsvp.expectedAttendees ?? 0} hint={`${s?.rsvp.submissions ?? 0} RSVP submissions`} icon={Icon.Guests} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Panel title="RSVP statistics" className="lg:col-span-5" action={<Link to="/admin/analytics" className="text-sm text-gold-dark hover:text-cocoa">Analytics</Link>}>
          {s ? <RsvpDonut byStatus={s.rsvp.byStatus} size={140} /> : <div className="h-40 animate-pulse rounded-xl bg-beige/40" />}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Activity (last 30 days)">
          {data ? (
            <div className="space-y-6">
              <DailyColumns rows={data.trends.map((t) => ({ date: t.date, value: t.websites ?? 0 }))} label="New invitation websites" />
              <DailyStackedBars rows={data.trends} height={130} />
            </div>
          ) : <div className="h-60 animate-pulse rounded-xl bg-beige/40" />}
        </Panel>
        <div className="space-y-6">
          <Panel title="Templates by category" action={<Link to="/admin/templates" className="text-sm text-gold-dark hover:text-cocoa">Library</Link>}>
            {data ? <BarList rows={data.templatesByCategory.map((c) => ({ label: c.name, value: c.templates }))} /> : <div className="h-32 animate-pulse rounded-xl bg-beige/40" />}
            {s && (
              <div className="mt-5 flex flex-wrap gap-2">
                {(Object.keys(s.templates.byStatus) as TemplateStatus[]).map((k) => (
                  <Link key={k} to={`/admin/templates?status=${k}`} className="rounded-full border border-beige px-3 py-1 text-xs text-cocoa-light hover:border-gold">{TEMPLATE_STATUS_LABELS[k]} <strong className="text-cocoa">{s.templates.byStatus[k]}</strong></Link>
                ))}
              </div>
            )}
          </Panel>
          <Panel title="Upcoming events" action={<Link to="/admin/events" className="text-sm text-gold-dark hover:text-cocoa">All events</Link>}>
            {data?.upcomingEvents.length ? (
              <ul className="divide-y divide-beige/60 text-sm">
                {data.upcomingEvents.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0"><p className="truncate font-medium text-cocoa">{e.title}</p><p className="text-xs text-muted">{e.owner.name} · {e._count.guests} guests</p></div>
                    <div className="text-right"><p className="text-cocoa-light">{formatDate(e.eventDate)}</p>{e.invitation && <StatusBadge kind="invitation" status={e.invitation.status} />}</div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted">No upcoming events.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
