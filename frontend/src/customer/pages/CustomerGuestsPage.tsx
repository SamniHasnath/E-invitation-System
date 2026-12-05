import { Link, useSearchParams } from 'react-router-dom';
import { customerApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { EmptyState, FilterSelect } from '../../components/ui/ListControls';
import { buttonClasses } from '../../components/ui/Button';
import { Icon } from '../../components/ui/Icons';
import { formatDate } from '../../utils/format';
import { GuestsManager } from '../events/GuestsManager';

/** Guest management across events: pick an event, manage its guest list. */
export function CustomerGuestsPage() {
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useFetch(() => customerApi.events());
  const eventId = params.get('event') ?? data?.[0]?.id ?? '';
  const event = data?.find((e) => e.id === eventId);

  return (
    <>
      <PageHeader eyebrow="Guest management" title="Guests" description="Add guests, share personal links, track who has opened the invitation and who has replied." />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      {!loading && !data?.length ? (
        <EmptyState icon={<Icon.Guests />} title="No events yet" action={<Link to="/customer/templates" className={buttonClasses('primary')}>Browse templates</Link>}>
          Guests belong to an event. Customise a template first to create your event.
        </EmptyState>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <FilterSelect label="Event" value={eventId} onChange={(v) => setParams({ event: v })} options={(data ?? []).map((e) => ({ value: e.id, label: `${e.title}${e.eventDate ? ` — ${formatDate(e.eventDate)}` : ''}` }))} />
            {event && <Link to={`/customer/events/${event.id}`} className="text-sm text-gold-dark hover:text-cocoa">Event details →</Link>}
          </div>
          {event && <GuestsManager key={event.id} eventId={event.id} eventTitle={event.title} hasWebsite={!!event.invitation} />}
        </>
      )}
    </>
  );
}
