import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { customerApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { useAuth } from '../../auth/hooks/useAuth';
import { ErrorPanel, PageHeader, Panel, StatCard } from '../../components/layout/DashboardParts';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { buttonClasses } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { RsvpDonut } from '../../components/charts/Charts';
import { firstName, formatDate, greeting } from '../../utils/format';
import { relative } from '../../utils/dates';

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useFetch(() => customerApi.dashboard());
  const s = data?.stats;

  return (
    <>
      <PageHeader
        eyebrow="My studio"
        title={`${greeting()}, ${firstName(user?.name ?? '')}`}
        description="Every celebration begins with a beautiful story. Let’s write yours."
        actions={<Link to="/customer/templates" className={buttonClasses('primary')}><Icon.Plus className="h-4 w-4" /> Choose a template</Link>}
      />

      {error && <div className="mb-6"><ErrorPanel message={error.message} onRetry={reload} /></div>}

      {!loading && s && s.invitations === 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="paper-texture relative mb-8 overflow-hidden rounded-3xl bg-brand p-8 text-on-brand sm:p-10">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-gold/25" />
          <div className="relative max-w-lg">
            <p className="text-xs uppercase tracking-[0.2em] text-gold">How it works</p>
            <h2 className="mt-2 font-heading font-semibold text-2xl sm:text-2xl">Your invitation, as a beautiful website.</h2>
            <ol className="mt-4 space-y-1.5 text-sm text-on-brand/80">
              <li>1 · Open a free live preview of any website template</li>
              <li>2 · Click Customize design and make it yours in the live editor</li>
              <li>3 · Publish and share one link with your guests</li>
            </ol>
            <Link to="/customer/templates" className={buttonClasses('gold', false, 'mt-6')}>Browse templates <Icon.Chevron className="h-4 w-4" /></Link>
          </div>
        </motion.div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} loading={loading} label="Invitation websites" value={s?.invitations ?? 0} hint={`${s?.publishedInvitations ?? 0} live · ${s?.views ?? 0} views`} icon={MoreIcons.Globe} />
        <StatCard index={1} loading={loading} label="Events" value={s?.events ?? 0} hint="each with its own website" icon={Icon.Calendar} />
        <StatCard index={2} loading={loading} label="Guests invited" value={s?.guests ?? 0} hint={`${s?.expectedAttendees ?? 0} people attending`} icon={Icon.Guests} />
        <StatCard index={3} loading={loading} label="Response rate" value={`${s?.responseRate ?? 0}%`} hint={`${s?.pending ?? 0} awaiting reply`} icon={Icon.Clock} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <Panel title="Upcoming events" className="lg:col-span-3" action={<Link to="/customer/events" className="text-sm text-gold-dark hover:text-cocoa">All events</Link>}>
          {loading ? (
            <div className="space-y-3">{[0, 1].map((i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-beige/40" />)}</div>
          ) : data?.upcomingEvents.length ? (
            <ul className="divide-y divide-beige/60">
              {data.upcomingEvents.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <Link to={`/customer/events/${e.id}`} className="min-w-0 hover:text-gold-dark">
                    <p className="truncate font-medium text-cocoa">{e.title}</p>
                    <p className="text-xs text-muted">{[formatDate(e.eventDate), e.venue, `${e.guestCount} guests`].filter(Boolean).join(' · ')}{e.eventDate && ` · ${relative(e.eventDate)}`}</p>
                  </Link>
                  <div className="flex shrink-0 items-center gap-2">
                    {e.invitation && <StatusBadge kind="invitation" status={e.invitation.status} />}
                    {e.invitation && <Link to={`/customer/invitations/${e.invitation.id}/edit`} className="rounded-full border border-beige px-3 py-1 text-xs text-cocoa-light hover:border-gold">Edit site</Link>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col items-center py-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ivory text-gold"><Icon.Calendar /></span>
              <p className="mt-4 font-heading font-semibold text-lg text-cocoa">No upcoming events</p>
              <p className="mt-1 max-w-xs text-sm text-muted">Events appear here once you customise a template and add your event date.</p>
            </div>
          )}
        </Panel>
        <Panel title="Guest responses" className="lg:col-span-2" action={<Link to="/customer/analytics" className="text-sm text-gold-dark hover:text-cocoa">Analytics</Link>}>
          {loading || !s ? <div className="h-40 animate-pulse rounded-xl bg-beige/40" /> : (
            <RsvpDonut byStatus={{ ACCEPTED: s.accepted, MAYBE: s.maybe, DECLINED: s.declined, PENDING: s.pending }} size={140} />
          )}
        </Panel>
      </div>
    </>
  );
}
