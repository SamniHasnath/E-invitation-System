import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { customerApi, type EventInput } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { formatDate } from '../../utils/format';
import { fromLocalInput, relative, toLocalInput } from '../../utils/dates';
import { ErrorPanel, PageHeader, Panel, StatCard } from '../../components/layout/DashboardParts';
import { Button, buttonClasses } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { Alert } from '../../components/ui/Alert';
import { TextField } from '../../components/ui/TextField';
import { Select, TextArea } from '../../components/ui/Fields';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { TemplateThumb } from '../../components/templates/TemplateThumb';
import { DailyStackedBars, RsvpDonut, StackedRows } from '../../components/charts/Charts';
import { GuestsManager } from './GuestsManager';
import { EVENT_STATUS_LABELS, SOURCE_LABELS, type EventItem, type EventStatus } from '../../types/domain';

type Tab = 'overview' | 'guests' | 'responses' | 'analytics';

export function EventDetailPage() {
  const { eventId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'overview';
  const navigate = useNavigate();
  const toast = useToast();
  const { data: event, error, loading, reload } = useFetch(() => customerApi.event(eventId), [eventId]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  if (loading || !event) return <div className="h-96 animate-pulse rounded-3xl bg-beige/40" />;

  return (
    <>
      <Link to="/customer/events" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> All events</Link>
      <PageHeader eyebrow={event.eventType ?? 'Event'} title={event.title}
        description={<>{formatDate(event.eventDate)}{event.eventDate && ` · ${relative(event.eventDate)}`}{event.venue && ` · ${event.venue}`} · <StatusBadge kind="event" status={event.status} /></>}
        actions={event.invitation ? <Link to={`/customer/invitations/${event.invitation.id}/edit`} className={buttonClasses('primary')}><MoreIcons.Edit className="h-4 w-4" /> Edit website</Link> : undefined} />
      <div className="mb-6">
        <Tabs<Tab> value={tab} onChange={(t) => setParams({ tab: t })} tabs={[
          { id: 'overview', label: 'Overview' }, { id: 'guests', label: 'Guests', count: event.guestCount }, { id: 'responses', label: 'RSVP history' }, { id: 'analytics', label: 'Analytics' },
        ]} />
      </div>

      {tab === 'overview' && <Overview event={event} onSaved={reload} onDelete={() => setConfirmDelete(true)} />}
      {tab === 'guests' && <GuestsManager eventId={event.id} eventTitle={event.title} hasWebsite={!!event.invitation} />}
      {tab === 'responses' && <Responses eventId={event.id} />}
      {tab === 'analytics' && <EventAnalytics eventId={event.id} />}

      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} tone="danger" title="Delete this event?" confirmLabel="Delete event"
        message={<>This permanently deletes <strong>{event.title}</strong>, its invitation website, guest list, RSVP responses and photos.</>}
        onConfirm={async () => { await customerApi.deleteEvent(event.id); toast('Event deleted'); navigate('/customer/events'); }} />
    </>
  );
}

function Overview({ event, onSaved, onDelete }: { event: EventItem; onSaved: () => void; onDelete: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState<EventInput>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm({
    title: event.title, hostNames: event.hostNames, eventDate: event.eventDate, endDate: event.endDate, venue: event.venue, venueAddress: event.venueAddress,
    mapUrl: event.mapUrl, dressCode: event.dressCode, rsvpDeadline: event.rsvpDeadline, message: event.message, status: event.status,
  }), [event]);
  const set = (k: keyof EventInput, v: string | null) => setForm((f) => ({ ...f, [k]: v }));
  const s = event.stats;

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await customerApi.updateEvent(event.id, form);
      toast('Event updated — your website shows the new details');
      onSaved();
    } catch (err) {
      const api = toApiError(err);
      setErrors({ ...api.fieldErrors, form: api.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="Guests" value={s?.totalGuests ?? 0} icon={Icon.Guests} />
          <StatCard index={1} label="Attending" value={s?.expectedAttendees ?? 0} icon={Icon.Check} />
          <StatCard index={2} label="Responded" value={`${s?.responseRate ?? 0}%`} icon={Icon.Clock} />
          <StatCard index={3} label="Website views" value={event.invitation?.viewCount ?? 0} icon={MoreIcons.Eye} />
        </div>
        <Panel title="Event details">
          <form onSubmit={save} noValidate className="space-y-4">
            {errors.form && <Alert tone="error">{errors.form}</Alert>}
            <p className="text-sm text-muted">These details are shared with your invitation website.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Event title" value={form.title ?? ''} onChange={(e) => set('title', e.target.value)} error={errors.title} maxLength={150} />
              <TextField label="Hosts / names" value={form.hostNames ?? ''} onChange={(e) => set('hostNames', e.target.value)} maxLength={150} />
              <TextField label="Starts" type="datetime-local" value={toLocalInput(form.eventDate)} onChange={(e) => set('eventDate', fromLocalInput(e.target.value))} error={errors.eventDate} />
              <TextField label="Ends" type="datetime-local" value={toLocalInput(form.endDate)} onChange={(e) => set('endDate', fromLocalInput(e.target.value))} error={errors.endDate} />
              <TextField label="Venue" value={form.venue ?? ''} onChange={(e) => set('venue', e.target.value)} maxLength={200} />
              <TextField label="RSVP deadline" type="datetime-local" value={toLocalInput(form.rsvpDeadline)} onChange={(e) => set('rsvpDeadline', fromLocalInput(e.target.value))} error={errors.rsvpDeadline} />
              <TextField className="sm:col-span-2" label="Venue address" value={form.venueAddress ?? ''} onChange={(e) => set('venueAddress', e.target.value)} maxLength={300} />
              <TextField label="Google Maps link" value={form.mapUrl ?? ''} onChange={(e) => set('mapUrl', e.target.value)} error={errors.mapUrl} placeholder="https://" />
              <TextField label="Dress code" value={form.dressCode ?? ''} onChange={(e) => set('dressCode', e.target.value)} maxLength={100} />
              <Select label="Event status" value={form.status ?? 'ACTIVE'} onChange={(e) => set('status', e.target.value as EventStatus)} hint={form.status === 'CANCELLED' ? 'Guests will see that the event is cancelled and cannot RSVP.' : undefined}>
                {(Object.keys(EVENT_STATUS_LABELS) as EventStatus[]).map((k) => <option key={k} value={k}>{EVENT_STATUS_LABELS[k]}</option>)}
              </Select>
            </div>
            <TextArea label="Invitation message" value={form.message ?? ''} onChange={(e) => set('message', e.target.value)} maxLength={2000} />
            <div className="flex justify-end"><Button type="submit" loading={busy}>Save details</Button></div>
          </form>
        </Panel>
      </div>
      <div className="space-y-6">
        {event.invitation ? (
          <div className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft">
            <TemplateThumb theme={event.invitation.template.theme} name={event.invitation.template.name} category={event.eventType} />
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between"><p className="font-heading font-semibold text-lg text-cocoa">Invitation website</p><StatusBadge kind="invitation" status={event.invitation.status} /></div>
              <p className="truncate font-mono text-xs text-muted">/invite/{event.invitation.slug}</p>
              <Link to={`/customer/invitations/${event.invitation.id}/edit`} className={buttonClasses('secondary', true, 'h-10')}>Open editor</Link>
            </div>
          </div>
        ) : (
          <Alert tone="info" title="No website yet"><Link to="/customer/templates" className="underline">Choose a template and click Customize design</Link>.</Alert>
        )}
        <Panel title="Danger zone">
          <p className="mb-4 text-sm text-muted">Deleting removes the website, guests and all responses.</p>
          <Button variant="secondary" className="!border-danger/40 !text-danger" onClick={onDelete}><MoreIcons.Trash className="h-4 w-4" /> Delete event</Button>
        </Panel>
      </div>
    </div>
  );
}

function Responses({ eventId }: { eventId: string }) {
  const { data, error, loading, reload } = useFetch(() => customerApi.responses(eventId), [eventId]);
  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  return (
    <Panel title="Every RSVP submission (newest first)">
      {loading ? <div className="h-32 animate-pulse rounded-xl bg-beige/40" /> : !data?.length ? <p className="text-sm text-muted">No responses yet.</p> : (
        <ol className="divide-y divide-beige/60">
          {data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-medium text-cocoa">{r.guest.name} {r.guest.groupName && <span className="text-xs font-normal text-muted">· {r.guest.groupName}</span>}</p>
                <p className="text-xs text-muted">{new Date(r.createdAt).toLocaleString()} · {SOURCE_LABELS[r.source]}</p>
                {(r.message || r.dietary) && <p className="mt-1 text-xs italic text-cocoa-light">{[r.message && `“${r.message}”`, r.dietary && `Dietary: ${r.dietary}`].filter(Boolean).join(' · ')}</p>}
              </div>
              <span className="flex items-center gap-2"><StatusBadge kind="rsvp" status={r.status} />{r.attendingCount ? <span className="text-xs text-muted">× {r.attendingCount}</span> : null}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function EventAnalytics({ eventId }: { eventId: string }) {
  const { data, error, loading, reload } = useFetch(() => customerApi.analytics(eventId), [eventId]);
  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  if (loading || !data) return <div className="h-64 animate-pulse rounded-2xl bg-beige/40" />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Panel title="Response distribution"><RsvpDonut byStatus={data.totals.byStatus} /></Panel>
      <Panel title="Responses by group"><StackedRows rows={data.groups.map((g) => ({ label: g.group, byStatus: g.byStatus }))} /></Panel>
      <Panel title="Responses over the last 30 days" className="lg:col-span-2"><DailyStackedBars rows={data.trend} /></Panel>
    </div>
  );
}
