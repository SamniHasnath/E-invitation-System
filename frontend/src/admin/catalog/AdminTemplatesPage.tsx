import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { formatDate } from '../../utils/format';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { Button, buttonClasses } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert } from '../../components/ui/Alert';
import { TextField } from '../../components/ui/TextField';
import { Select } from '../../components/ui/Fields';
import { Checkbox } from '../../components/ui/Checkbox';
import { EmptyState, FilterSelect, Pagination, SearchInput } from '../../components/ui/ListControls';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { TemplateThumb } from '../../components/templates/TemplateThumb';
import { motion } from 'framer-motion';
import { TiltCard, staggerContainer, staggerItem } from '../../components/ui/Motion';
import { DevicePreview } from '../../site/DevicePreview';
import { THEME_PRESETS } from '../templates/themePresets';
import { TEMPLATE_STATUS_LABELS, type AdminTemplate, type TemplateStatus } from '../../types/domain';

const STATUSES: (TemplateStatus | '')[] = ['', 'PUBLISHED', 'DRAFT', 'INACTIVE', 'ARCHIVED'];

/** Card actions: clearly visible outlined buttons that fill with maroon on hover. */
const ACTION = 'inline-flex h-9 items-center gap-1.5 rounded-full border border-beige-dark bg-surface px-3 text-xs font-medium text-cocoa transition-colors hover:border-brand hover:bg-brand hover:text-on-brand';

export function AdminTemplatesPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as TemplateStatus | '';
  const categoryId = params.get('category') ?? '';
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('updated');
  const [page, setPage] = useState(1);
  const cats = useFetch(() => adminApi.categories());
  const { data, error, loading, reload } = useFetch(
    () => adminApi.templates({ page, pageSize: 24, q: q || undefined, status: status || undefined, categoryId: categoryId || undefined, sort }),
    [page, q, status, categoryId, sort],
  );
  const [preview, setPreview] = useState<AdminTemplate | null>(null);
  const [creating, setCreating] = useState(params.get('new') === '1');
  const [confirm, setConfirm] = useState<{ t: AdminTemplate; action: 'delete' | 'archive' } | null>(null);
  const setParam = (k: string, v: string) => { const n = new URLSearchParams(params); if (v) n.set(k, v); else n.delete(k); setParams(n); setPage(1); };

  async function act(t: AdminTemplate, s: TemplateStatus, msg: string) {
    try {
      await adminApi.setTemplateStatus(t.id, s);
      toast(msg);
      await reload();
    } catch (e) {
      toast(toApiError(e).message, 'error');
    }
  }

  return (
    <>
      <PageHeader eyebrow="Template library" title="Invitation website templates" description="Original templates that customers preview, customise and pay to publish. Customers never change these originals."
        actions={<Button icon={<Icon.Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>New template</Button>} />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {STATUSES.map((s) => (
          <button key={s || 'all'} onClick={() => setParam('status', s)} className={`shrink-0 rounded-full border px-4 py-1.5 text-sm ${status === s ? 'border-brand bg-brand text-on-brand' : 'border-beige bg-surface text-cocoa-light hover:border-gold'}`}>
            {s ? TEMPLATE_STATUS_LABELS[s] : 'All'}{data?.counts && <span className="ml-1.5 opacity-70">{s ? data.counts[s] : Object.values(data.counts).reduce((a, b) => a + b, 0)}</span>}
          </button>
        ))}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Search name or style" label="Search templates" />
        <FilterSelect label="Category" value={categoryId} onChange={(v) => setParam('category', v)} options={[{ value: '', label: 'All categories' }, ...(cats.data ?? []).map((c) => ({ value: c.id, label: c.name }))]} />
        <FilterSelect label="Sort" value={sort} onChange={setSort} options={[{ value: 'updated', label: 'Recently updated' }, { value: 'created', label: 'Newest' }, { value: 'name', label: 'Name A–Z' }, { value: 'popular', label: 'Most used' }]} />
      </div>

      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-80 animate-pulse rounded-3xl bg-beige/40" />)}</div>
      ) : !data?.items.length ? (
        <EmptyState icon={<Icon.Template />} title="No templates match" action={<Button onClick={() => setCreating(true)}>Create a template</Button>}>Try another filter, or create a new template.</EmptyState>
      ) : (
        <>
          <motion.div key={`page-${page}`} className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3" variants={staggerContainer} initial="hidden" animate="show">
            {data.items.map((t) => (
              <TiltCard key={t.id} variants={staggerItem} max={4} className="group flex flex-col overflow-hidden rounded-3xl border border-beige/80 bg-surface shadow-soft transition-shadow duration-300 hover:shadow-lift">
                <button type="button" onClick={() => setPreview(t)} className="shimmer-on-hover relative block overflow-hidden" aria-label={`Preview ${t.name}`}>
                  <div className="transition-transform duration-700 ease-out group-hover:scale-[1.05]"><TemplateThumb theme={t.theme} name={t.name} category={t.category?.slug} thumbnailUrl={t.thumbnailUrl} /></div>
                  <span className="absolute left-3 top-3 z-[1]"><StatusBadge kind="template" status={t.status} /></span>
                </button>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold-dark">{t.category?.name ?? 'Uncategorised'} · {t.style ?? '—'}</p>
                  <h2 className="mt-1 font-heading font-semibold text-xl text-cocoa">{t.name}</h2>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-xs text-muted">
                    <div><dt>Sections</dt><dd className="font-medium text-cocoa">{t._count.sections}</dd></div>
                    <div><dt>Price</dt><dd className="font-medium text-cocoa">{t.price > 0 ? t.price.toLocaleString() : 'Free'}</dd></div>
                    <div><dt>Websites</dt><dd className="font-medium text-cocoa">{t._count.invitations}</dd></div>
                  </dl>
                  <p className="mt-3 text-[11px] text-muted">Created {formatDate(t.createdAt)} · Updated {formatDate(t.updatedAt)}</p>
                  <div className="mt-auto flex flex-wrap gap-2 pt-4">
                    <button type="button" onClick={() => setPreview(t)} className={buttonClasses('secondary', false, 'h-9 px-3 text-xs')}><MoreIcons.Eye className="h-3.5 w-3.5" /> Preview</button>
                    <Link to={`/admin/templates/${t.id}`} className={buttonClasses('secondary', false, 'h-9 px-3 text-xs')}><MoreIcons.Edit className="h-3.5 w-3.5" /> Edit</Link>
                    {t.status === 'PUBLISHED'
                      ? <button type="button" onClick={() => act(t, 'INACTIVE', 'Template deactivated')} className={ACTION}><MoreIcons.Eye className="h-3.5 w-3.5" /> Deactivate</button>
                      : t.status !== 'ARCHIVED' && <button type="button" onClick={() => act(t, 'PUBLISHED', 'Template published')} className={buttonClasses('primary', false, 'h-9 px-3 text-xs')}>Publish</button>}
                    {t.status === 'ARCHIVED'
                      ? <button type="button" onClick={() => act(t, 'DRAFT', 'Template restored as draft')} className={ACTION}><MoreIcons.Refresh className="h-3.5 w-3.5" /> Restore</button>
                      : <button type="button" onClick={() => setConfirm({ t, action: 'archive' })} className={ACTION}><MoreIcons.Inbox className="h-3.5 w-3.5" /> Archive</button>}
                    <button type="button" aria-label={`Duplicate ${t.name}`} onClick={async () => { const c = await adminApi.duplicateTemplate(t.id); toast(`Created “${c.name}”`); await reload(); }} className={ACTION}><MoreIcons.Copy className="h-3.5 w-3.5" /> Duplicate</button>
                    {(() => {
                      const inUse = t._count.invitations + t._count.requests;
                      return (
                        <button type="button" aria-label={`Delete ${t.name}`} disabled={inUse > 0} onClick={() => setConfirm({ t, action: 'delete' })}
                          title={inUse > 0 ? `Used by ${inUse} customer website${inUse === 1 ? '' : 's'} — archive it instead` : 'Delete permanently'}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-danger/40 px-3 text-xs font-medium text-danger transition-colors hover:bg-danger hover:text-white disabled:cursor-not-allowed disabled:border-beige disabled:text-muted disabled:hover:bg-transparent">
                          <MoreIcons.Trash className="h-3.5 w-3.5" /> Delete
                        </button>
                      );
                    })()}
                  </div>
                </div>
              </TiltCard>
            ))}
          </motion.div>
          <div className="mt-4 overflow-hidden rounded-2xl border border-beige/80 bg-surface"><Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="templates" /></div>
        </>
      )}

      <AdminPreviewModal template={preview} onClose={() => setPreview(null)} />
      <NewTemplateModal open={creating} onClose={() => setCreating(false)} />
      <ConfirmDialog open={!!confirm} onClose={() => setConfirm(null)} tone="danger"
        title={confirm?.action === 'delete' ? 'Delete template?' : 'Archive template?'} confirmLabel={confirm?.action === 'delete' ? 'Delete' : 'Archive'}
        message={confirm?.action === 'delete' ? <>Permanently delete <strong>{confirm.t.name}</strong> with its sections and fields?</> : <>Customers won’t see <strong>{confirm?.t.name}</strong> anymore. Existing invitation websites keep working.</>}
        onConfirm={async () => {
          if (!confirm) return;
          if (confirm.action === 'delete') { await adminApi.deleteTemplate(confirm.t.id); toast('Template deleted'); }
          else { await adminApi.setTemplateStatus(confirm.t.id, 'ARCHIVED'); toast('Template archived'); }
          await reload();
        }} />
    </>
  );
}

export function AdminPreviewModal({ template, onClose }: { template: { id: string; name: string } | null; onClose: () => void }) {
  const { data, error, loading } = useFetch(() => (template ? adminApi.previewTemplate(template.id) : Promise.resolve(null)), [template?.id]);
  return (
    <Modal open={!!template} onClose={onClose} size="xl" title={`Preview · ${template?.name ?? ''}`} description="Interactive preview with sample event data. RSVPs here are not saved."
      footer={template ? <><button className={buttonClasses('secondary')} onClick={onClose}>Close</button><Link to={`/admin/templates/${template.id}`} className={buttonClasses('primary')}>Open in builder</Link></> : undefined}>
      {error ? <Alert tone="error">{error.message}</Alert> : loading || !data ? <div className="h-[65vh] animate-pulse rounded-2xl bg-beige/40" /> : <DevicePreview payload={data} height="65vh" />}
    </Modal>
  );
}

function NewTemplateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const cats = useFetch(() => adminApi.categories());
  const [form, setForm] = useState({ name: '', categoryId: '', style: '', preset: '0', starter: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.categoryId) errs.categoryId = 'Choose a category';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const t = await adminApi.createTemplate({ name: form.name.trim(), categoryId: form.categoryId, style: form.style.trim() || null, theme: THEME_PRESETS[Number(form.preset)].theme, withStarterSections: form.starter });
      navigate(`/admin/templates/${t.id}`);
    } catch (err) {
      const a = toApiError(err);
      setErrors({ ...a.fieldErrors, form: a.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="New template" description="Start from a category’s complete website structure, then customise everything in the builder.">
      <form noValidate onSubmit={submit} className="space-y-4">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <TextField label="Template name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus placeholder="Elegant Bloom" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} error={errors.categoryId}>
            <option value="">— Choose —</option>
            {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <TextField label="Style label" value={form.style} onChange={(e) => setForm({ ...form, style: e.target.value })} placeholder="Floral Wedding" maxLength={60} />
        </div>
        <Select label="Starting theme" value={form.preset} onChange={(e) => setForm({ ...form, preset: e.target.value })}>
          {THEME_PRESETS.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
        </Select>
        <div className="overflow-hidden rounded-2xl border border-beige"><TemplateThumb theme={THEME_PRESETS[Number(form.preset)].theme} name={form.name || 'Your template'} category={cats.data?.find((c) => c.id === form.categoryId)?.slug} className="aspect-[16/7]" /></div>
        <Checkbox label="Start with the category’s complete website (sections, fields and sample data)" checked={form.starter} onChange={(e) => setForm({ ...form, starter: e.target.checked })} />
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>Create & open builder</Button>
        </div>
      </form>
    </Modal>
  );
}
