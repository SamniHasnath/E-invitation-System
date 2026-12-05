import { Link, Navigate } from 'react-router-dom';
import { adminApi, customerApi } from '../services/api/domain';
import { useFetch } from '../utils/useFetch';
import { formatDate } from '../utils/format';
import { ErrorPanel, PageHeader } from '../components/layout/DashboardParts';
import { buttonClasses } from '../components/ui/Button';
import { EmptyState } from '../components/ui/ListControls';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Icon, MoreIcons } from '../components/ui/Icons';
import { TemplateThumb } from '../components/templates/TemplateThumb';

/** Sidebar "Template Builder": pick a template to open in the builder, or start a new one. */
export function BuilderChooserPage() {
  const { data, error, loading, reload } = useFetch(() => adminApi.templates({ pageSize: 12, sort: 'updated' }));
  return (
    <>
      <PageHeader eyebrow="Template builder" title="Open the builder" description="Edit sections, fields, theme and sample data of a template — or create a new one."
        actions={<Link to="/admin/templates?new=1" className={buttonClasses('primary')}><Icon.Plus className="h-4 w-4" /> New template</Link>} />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <p className="mb-3 text-sm text-muted">Recently updated</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading && [0, 1, 2, 3].map((i) => <div key={i} className="h-48 animate-pulse rounded-2xl bg-beige/40" />)}
        {data?.items.map((t) => (
          <Link key={t.id} to={`/admin/templates/${t.id}`} className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft transition-shadow hover:shadow-lift">
            <TemplateThumb theme={t.theme} name={t.name} category={t.category?.slug} thumbnailUrl={t.thumbnailUrl} />
            <div className="flex items-center justify-between gap-2 p-3"><div className="min-w-0"><p className="truncate font-medium text-cocoa">{t.name}</p><p className="text-xs text-muted">Updated {formatDate(t.updatedAt)}</p></div><StatusBadge kind="template" status={t.status} /></div>
          </Link>
        ))}
      </div>
    </>
  );
}

/** Sidebar "Invitation Editor": jump straight in when there is one website, otherwise choose. */
export function EditorChooserPage() {
  const { data, error, loading, reload } = useFetch(() => customerApi.invitations());
  if (data?.length === 1) return <Navigate to={`/customer/invitations/${data[0].id}/edit`} replace />;
  return (
    <>
      <PageHeader eyebrow="Invitation editor" title="Which website do you want to edit?" />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      {loading ? <div className="h-40 animate-pulse rounded-2xl bg-beige/40" /> : !data?.length ? (
        <EmptyState icon={<MoreIcons.Globe />} title="No invitation websites yet" action={<Link to="/customer/templates" className={buttonClasses('primary')}>Browse templates</Link>}>
          Pick a template, open its live preview and click Customize design to start your website.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.map((i) => (
            <li key={i.id}>
              <Link to={`/customer/invitations/${i.id}/edit`} className="flex items-center gap-4 rounded-2xl border border-beige/80 bg-surface p-3 shadow-soft hover:border-gold">
                <div className="w-28 shrink-0 overflow-hidden rounded-xl"><TemplateThumb theme={{ ...i.template.theme, ...i.theme }} name={i.template.name} category={i.template.category?.slug} /></div>
                <div className="min-w-0 flex-1"><p className="truncate font-medium text-cocoa">{i.event.title}</p><p className="text-xs text-muted">{i.template.name} · /invite/{i.slug}</p></div>
                <StatusBadge kind="invitation" status={i.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
