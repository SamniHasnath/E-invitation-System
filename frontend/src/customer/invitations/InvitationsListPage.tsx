import { Link } from 'react-router-dom';
import { customerApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { copyText } from '../../utils/clipboard';
import { formatDate } from '../../utils/format';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { buttonClasses } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { TemplateThumb } from '../../components/templates/TemplateThumb';

export function InvitationsListPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => customerApi.invitations());
  return (
    <>
      <PageHeader eyebrow="My invitation websites" title="Invitation websites" description="Your own copies of the templates you were approved for. Personalise, publish and share them." />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      {loading ? <div className="grid gap-6 md:grid-cols-2">{[0, 1].map((i) => <div key={i} className="h-72 animate-pulse rounded-3xl bg-beige/40" />)}</div>
        : !data?.length ? (
          <EmptyState icon={<MoreIcons.Globe />} title="No invitation websites yet" action={<Link to="/customer/templates" className={buttonClasses('primary')}>Browse templates</Link>}>
            Open a template’s live preview and click Customize design to create your website.
          </EmptyState>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {data.map((i) => (
              <article key={i.id} className="overflow-hidden rounded-3xl border border-beige/80 bg-surface shadow-soft">
                <div className="relative">
                  <TemplateThumb theme={{ ...i.template.theme, ...i.theme }} name={i.template.name} category={i.template.category?.slug} />
                  <span className="absolute left-3 top-3 flex gap-1.5">
                    <StatusBadge kind="invitation" status={i.status} />
                    {!i.paid && <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-gold-dark shadow-sm">Payment due to publish</span>}
                  </span>
                </div>
                <div className="p-5">
                  <h2 className="font-heading font-semibold text-xl text-cocoa">{i.event.title}</h2>
                  <p className="mt-0.5 text-sm text-muted">{i.template.name} · {formatDate(i.event.eventDate)}</p>
                  <p className="mt-2 truncate font-mono text-xs text-cocoa-light">{i.url}</p>
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[['Views', i.viewCount], ['Guests', i.event._count.guests], ['Replies', i.responses]].map(([k, v]) => (
                      <div key={k} className="rounded-xl bg-ivory py-2"><dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt><dd className="font-heading font-semibold text-xl text-cocoa">{v}</dd></div>
                    ))}
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to={`/customer/invitations/${i.id}/edit`} className={buttonClasses('primary', false, 'h-10 px-4')}><MoreIcons.Edit className="h-4 w-4" /> Edit website</Link>
                    <button type="button" onClick={async () => toast((await copyText(i.url)) ? 'Link copied' : 'Couldn’t copy')} className={buttonClasses('secondary', false, 'h-10 px-4')}><MoreIcons.Copy className="h-4 w-4" /> Copy URL</button>
                    {i.status === 'PUBLISHED' && <a href={i.url} target="_blank" rel="noreferrer" className={buttonClasses('ghost', false, 'h-10 px-4')}><MoreIcons.External className="h-4 w-4" /> Open</a>}
                    <Link to={`/customer/events/${i.event.id}?tab=guests`} className={buttonClasses('ghost', false, 'h-10 px-4')}>Guests</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
    </>
  );
}
