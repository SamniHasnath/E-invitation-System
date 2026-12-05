import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { formatDate } from '../../utils/format';
import { relative } from '../../utils/dates';
import { ErrorPanel, PageHeader, Panel } from '../../components/layout/DashboardParts';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Modal } from '../../components/ui/Modal';
import { TextArea } from '../../components/ui/Fields';
import { FilterSelect, Pagination, SearchInput, SkeletonRows, TableShell, theadClass, thClass } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Tabs } from '../../components/ui/Tabs';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { TemplateThumb } from '../../components/templates/TemplateThumb';
import { ActivityTimeline } from '../../components/workflow/ActivityTimeline';
import { AdminPreviewModal } from '../catalog/AdminTemplatesPage';
import { REQUEST_STATUS_LABELS, type RequestStatus } from '../../types/domain';

const STATUSES: (RequestStatus | '')[] = ['', 'PENDING', 'NEEDS_INFORMATION', 'APPROVED', 'REJECTED', 'CANCELLED'];

export function AdminRequestsPage() {
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as RequestStatus | '';
  const [q, setQ] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const cats = useFetch(() => adminApi.categories());
  const { data, error, loading, reload } = useFetch(() => adminApi.requests({ page, pageSize: 15, q: q || undefined, status: status || undefined, categoryId: categoryId || undefined }), [page, q, status, categoryId]);

  return (
    <>
      <PageHeader eyebrow="Template requests" title="Requests & approvals" description="Customers request a template for their event. Approve it to let them create their own invitation website." />
      <div className="mb-4">
        <Tabs<RequestStatus | ''> value={status} onChange={(s) => { setParams(s ? { status: s } : {}); setPage(1); }}
          tabs={STATUSES.map((s) => ({ id: s, label: s ? REQUEST_STATUS_LABELS[s] : 'All', count: data?.counts ? (s ? data.counts[s] : Object.values(data.counts).reduce((a, b) => a + b, 0)) : undefined }))} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Event, customer or template" label="Search requests" />
        <FilterSelect label="Category" value={categoryId} onChange={(v) => { setCategoryId(v); setPage(1); }} options={[{ value: '', label: 'All categories' }, ...(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <TableShell footer={data && <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="requests" />}>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className={theadClass}><tr><th className={thClass}>Event</th><th className={thClass}>Customer</th><th className={thClass}>Template</th><th className={thClass}>Event date</th><th className={thClass}>Submitted</th><th className={thClass}>Status</th></tr></thead>
          <tbody className="divide-y divide-beige/50">
            {loading && <SkeletonRows cols={6} />}
            {!loading && data?.items.length === 0 && <tr><td colSpan={6} className="px-5 py-14 text-center text-muted">No requests here.</td></tr>}
            {!loading && data?.items.map((r) => (
              <tr key={r.id} className="hover:bg-ivory/40">
                <td className="px-5 py-3"><Link to={`/admin/requests/${r.id}`} className="font-medium text-cocoa hover:text-gold-dark">{r.eventTitle}</Link>{r.guestEstimate && <p className="text-xs text-muted">~{r.guestEstimate} guests</p>}</td>
                <td className="px-5 py-3"><p className="text-cocoa">{r.customer?.name}</p><p className="text-xs text-muted">{r.customer?.email}</p></td>
                <td className="px-5 py-3 text-cocoa-light">{r.template.name}<p className="text-xs text-muted">{r.template.category?.name}</p></td>
                <td className="px-5 py-3 text-cocoa-light">{formatDate(r.eventDate)}</td>
                <td className="px-5 py-3 text-cocoa-light">{relative(r.createdAt)}</td>
                <td className="px-5 py-3"><StatusBadge kind="request" status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableShell>
    </>
  );
}

type Decision = { status: RequestStatus; title: string; confirm: string; needsNote: boolean; hint: string };
const DECISIONS: Record<string, Decision> = {
  APPROVED: { status: 'APPROVED', title: 'Approve request', confirm: 'Approve', needsNote: false, hint: 'The customer can then create their invitation website from this template. Optional note for them:' },
  NEEDS_INFORMATION: { status: 'NEEDS_INFORMATION', title: 'Request more information', confirm: 'Send request', needsNote: true, hint: 'What do you need from the customer?' },
  REJECTED: { status: 'REJECTED', title: 'Reject request', confirm: 'Reject', needsNote: true, hint: 'Explain why — the customer will see this note.' },
  PENDING: { status: 'PENDING', title: 'Move back to pending', confirm: 'Move to pending', needsNote: false, hint: 'Optional note for the customer:' },
};

export function AdminRequestDetailPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { data: r, error, loading, reload } = useFetch(() => adminApi.request(id), [id]);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [noteTab, setNoteTab] = useState<'message' | 'internal'>('message');

  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  if (loading || !r) return <div className="h-96 animate-pulse rounded-3xl bg-beige/40" />;

  async function decide() {
    if (!decision) return;
    if (decision.needsNote && !note.trim()) return setDecisionError('Please add a note for the customer.');
    setBusy(true);
    setDecisionError(null);
    try {
      await adminApi.reviewRequest(r!.id, decision.status, note.trim() || undefined);
      toast(`Request ${REQUEST_STATUS_LABELS[decision.status].toLowerCase()}`);
      setDecision(null);
      setNote('');
      await reload();
    } catch (e) {
      setDecisionError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  const allowed = r.allowedTransitions ?? [];
  return (
    <>
      <Link to="/admin/requests" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> All requests</Link>
      <PageHeader eyebrow="Template request" title={r.eventTitle} description={<>From <Link className="text-gold-dark" to={`/admin/customers/${r.customer?.id}`}>{r.customer?.name}</Link> · {formatDate(r.createdAt)} · <StatusBadge kind="request" status={r.status} /></>} />

      {r.reviewedAt && <div className="mb-6"><Alert tone="info" title={`Last reviewed by ${r.reviewedByName ?? 'admin'} · ${relative(r.reviewedAt)}`}>{r.responseNote ?? 'No note'}</Alert></div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="Decision">
            {allowed.length === 0 ? (
              <p className="text-sm text-muted">{r.status === 'CANCELLED' ? 'The customer cancelled this request.' : r.event?.invitation ? 'Approved and the customer has created their website — no further decisions.' : 'No further actions available.'}</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allowed.includes('APPROVED') && <Button icon={<Icon.Check className="h-4 w-4" />} onClick={() => setDecision(DECISIONS.APPROVED)}>Approve</Button>}
                {allowed.includes('NEEDS_INFORMATION') && <Button variant="secondary" onClick={() => setDecision(DECISIONS.NEEDS_INFORMATION)}>Request information</Button>}
                {allowed.includes('REJECTED') && <Button variant="secondary" className="!text-danger" onClick={() => setDecision(DECISIONS.REJECTED)}>Reject</Button>}
                {allowed.includes('PENDING') && <Button variant="ghost" onClick={() => setDecision(DECISIONS.PENDING)}>Back to pending</Button>}
              </div>
            )}
            {r.event?.invitation && <p className="mt-4 text-sm text-muted">Website: <span className="font-mono text-xs">/invite/{r.event.invitation.slug}</span> · <StatusBadge kind="invitation" status={r.event.invitation.status} /></p>}
          </Panel>

          <Panel title="Timeline & notes">
            <div className="mb-4"><Tabs<'message' | 'internal'> value={noteTab} onChange={setNoteTab} tabs={[{ id: 'message', label: 'Message customer' }, { id: 'internal', label: 'Internal note' }]} /></div>
            <ActivityTimeline activities={r.activities ?? []} viewer="ADMIN"
              placeholder={noteTab === 'internal' ? 'Only admins can see this note…' : 'Write to the customer (they’ll also get an email)…'}
              sendLabel={noteTab === 'internal' ? 'Add internal note' : 'Send message'}
              onSend={async (m) => { if (noteTab === 'internal') await adminApi.noteRequest(r.id, m); else await adminApi.messageRequest(r.id, m); await reload(); toast(noteTab === 'internal' ? 'Note added' : 'Message sent'); }} />
          </Panel>
        </div>

        <div className="space-y-6">
          <div className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft">
            <TemplateThumb theme={r.template.theme} name={r.template.name} category={r.template.category?.slug} />
            <div className="space-y-2 p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gold-dark">{r.template.category?.name} · {r.template.style}</p>
              <p className="font-heading font-semibold text-lg text-cocoa">{r.template.name} <StatusBadge kind="template" status={r.template.status} /></p>
              <div className="flex gap-2"><Button variant="secondary" className="h-9 px-4" onClick={() => setPreview(true)}><MoreIcons.Eye className="h-4 w-4" /> Preview</Button><Link to={`/admin/templates/${r.template.id}`} className="inline-flex h-9 items-center rounded-full px-4 text-sm text-cocoa hover:bg-beige/50">Builder</Link></div>
            </div>
          </div>
          <Panel title="Request details">
            <dl className="space-y-3 text-sm">
              {[
                ['Event date', r.eventDate ? new Date(r.eventDate).toLocaleString() : null],
                ['Venue', [r.venue, r.venueAddress].filter(Boolean).join(', ')],
                ['Estimated guests', r.guestEstimate],
                ...Object.entries(r.details ?? {}).map(([k, v]) => [k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()), v]),
                ['Message', r.message], ['Special requirements', r.specialRequirements], ['Photo preferences', r.photoPreferences],
                ['Contact', [r.contactName, r.contactEmail, r.contactPhone].filter(Boolean).join(' · ')],
              ].filter(([, v]) => v).map(([k, v]) => <div key={String(k)}><dt className="text-xs uppercase tracking-wider text-muted">{k}</dt><dd className="mt-0.5 whitespace-pre-line text-cocoa">{String(v)}</dd></div>)}
            </dl>
          </Panel>
        </div>
      </div>

      <Modal open={!!decision} onClose={() => setDecision(null)} title={decision?.title ?? ''}
        footer={<><Button variant="secondary" onClick={() => setDecision(null)}>Cancel</Button><Button loading={busy} onClick={decide} className={decision?.status === 'REJECTED' ? '!bg-danger' : ''}>{decision?.confirm}</Button></>}>
        <div className="space-y-3">
          {decisionError && <Alert tone="error">{decisionError}</Alert>}
          <TextArea label={decision?.hint ?? ''} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </div>
      </Modal>
      <AdminPreviewModal template={preview ? r.template : null} onClose={() => setPreview(false)} />
    </>
  );
}
