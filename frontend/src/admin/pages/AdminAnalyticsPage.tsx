import { adminApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, PageHeader, Panel, StatCard } from '../../components/layout/DashboardParts';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { BarList, DailyStackedBars, RsvpDonut, StackedRows } from '../../components/charts/Charts';
import { SOURCE_LABELS, type RsvpSource } from '../../types/domain';

export function AdminAnalyticsPage() {
  const { data, error, loading, reload } = useFetch(() => adminApi.analytics());
  const t = data?.totals;
  return (
    <>
      <PageHeader eyebrow="RSVP analytics" title="Platform-wide responses" description="Real RSVP data across every invitation website." />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={loading} label="Guests on lists" value={t?.totalGuests ?? 0} icon={Icon.Guests} />
        <StatCard index={1} loading={loading} label="Responded" value={t?.responded ?? 0} hint={`${t?.responseRate ?? 0}% response rate`} icon={Icon.Check} />
        <StatCard index={2} loading={loading} label="Expected attendees" value={t?.expectedAttendees ?? 0} icon={Icon.Users} />
        <StatCard index={3} loading={loading} label="RSVP submissions" value={t?.submissions ?? 0} hint="Including changed replies" icon={MoreIcons.Inbox} />
      </div>
      {data && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Panel title="Response distribution"><RsvpDonut byStatus={data.totals.byStatus} /></Panel>
          <Panel title="By category"><StackedRows rows={data.byCategory.map((c) => ({ label: c.category[0].toUpperCase() + c.category.slice(1), byStatus: c.byStatus }))} /></Panel>
          <Panel title="Responses per day (last 30 days)" className="lg:col-span-2"><DailyStackedBars rows={data.trend} /></Panel>
          <Panel title="Most active events">
            <BarList rows={data.topEvents.map((e) => ({ label: `${e.title} — ${e.owner}`, value: e.responded, hint: `${e.guests} guests · ${e.attending} attending` }))} format={(v) => `${v} replies`} />
          </Panel>
          <Panel title="How guests replied">
            <BarList rows={data.sources.map((s) => ({ label: SOURCE_LABELS[s.source as RsvpSource] ?? s.source, value: s.count }))} />
          </Panel>
        </div>
      )}
    </>
  );
}
