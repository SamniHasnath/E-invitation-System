import { useRef, useState } from 'react';
import { adminApi, assetUrl } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { copyText } from '../../utils/clipboard';
import { formatDate } from '../../utils/format';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState, FilterSelect, Pagination } from '../../components/ui/ListControls';
import { MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import type { MediaItem, MediaScope } from '../../types/domain';

const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

/** Template thumbnails, hero / gallery images and shared library assets. */
export function AdminMediaPage() {
  const toast = useToast();
  const [scope, setScope] = useState<MediaScope | ''>('');
  const [templateId, setTemplateId] = useState('');
  const [page, setPage] = useState(1);
  const templates = useFetch(() => adminApi.templates({ pageSize: 100 }));
  const { data, error, loading, reload } = useFetch(() => adminApi.media({ page, pageSize: 30, scope: scope || undefined, templateId: templateId || undefined }), [page, scope, templateId]);
  const [uploadTo, setUploadTo] = useState('LIBRARY');
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<MediaItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setUploadError(null);
    try {
      for (const f of Array.from(files)) await adminApi.uploadMedia(f, uploadTo === 'LIBRARY' ? 'LIBRARY' : 'TEMPLATE', uploadTo === 'LIBRARY' ? undefined : uploadTo);
      toast(`${files.length} file${files.length === 1 ? '' : 's'} uploaded`);
      await reload();
    } catch (e) {
      setUploadError(toApiError(e).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <>
      <PageHeader eyebrow="Media library" title="Media" description="Images used by templates: thumbnails, hero and gallery images, and shared assets. Customers upload their own photos per event." />
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-beige/80 bg-surface p-4 sm:flex-row sm:items-center">
        <span className="text-sm text-cocoa">Upload to</span>
        <FilterSelect label="Upload destination" value={uploadTo} onChange={setUploadTo} options={[{ value: 'LIBRARY', label: 'Shared library' }, ...(templates.data?.items ?? []).map((t) => ({ value: t.id, label: `Template: ${t.name}` }))]} />
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        <Button loading={busy} loadingText="Uploading…" icon={<MoreIcons.Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Upload images</Button>
        {data && <span className="text-xs text-muted sm:ml-auto">{data.storage.files} files · {size(data.storage.bytes)} stored</span>}
      </div>
      {uploadError && <div className="mb-4"><Alert tone="error">{uploadError}</Alert></div>}
      <div className="mb-4 flex flex-wrap gap-2">
        <FilterSelect label="Scope" value={scope} onChange={(v) => { setScope(v as MediaScope | ''); setPage(1); }} options={[{ value: '', label: 'Templates & library' }, { value: 'TEMPLATE', label: 'Template assets' }, { value: 'LIBRARY', label: 'Shared library' }]} />
        <FilterSelect label="Template" value={templateId} onChange={(v) => { setTemplateId(v); setPage(1); }} options={[{ value: '', label: 'Any template' }, ...(templates.data?.items ?? []).map((t) => ({ value: t.id, label: t.name }))]} />
      </div>
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      {loading ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-2xl bg-beige/40" />)}</div>
        : !data?.items.length ? <EmptyState icon={<MoreIcons.Image />} title="No media yet">Upload thumbnails, hero images and gallery images for your templates.</EmptyState>
        : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
              {data.items.map((m) => (
                <figure key={m.id} className="group overflow-hidden rounded-2xl border border-beige/80 bg-surface">
                  <div className="relative aspect-square">
                    <img src={assetUrl(m.url)} alt={m.originalName ?? ''} loading="lazy" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 flex items-end justify-end gap-1 bg-gradient-to-t from-black/50 to-transparent p-2 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                      <button onClick={async () => toast((await copyText(m.url)) ? 'URL copied' : 'Couldn’t copy')} className="rounded-lg bg-white/90 p-1.5 text-cocoa" aria-label="Copy URL"><MoreIcons.Copy className="h-4 w-4" /></button>
                      <button onClick={() => setDeleting(m)} className="rounded-lg bg-white/90 p-1.5 text-danger" aria-label="Delete"><MoreIcons.Trash className="h-4 w-4" /></button>
                    </div>
                  </div>
                  <figcaption className="px-3 py-2 text-[11px] text-muted">
                    <p className="truncate text-cocoa">{m.originalName ?? 'image'}</p>
                    <p className="truncate">{m.scope === 'LIBRARY' ? 'Library' : m.template?.name ?? 'Template'} · {size(m.sizeBytes)} · {formatDate(m.createdAt)}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-4 overflow-hidden rounded-2xl border border-beige/80 bg-surface"><Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} noun="files" /></div>
          </>
        )}
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} tone="danger" title="Delete this image?" confirmLabel="Delete"
        message="Images still used by a template or invitation cannot be deleted — replace them there first."
        onConfirm={async () => {
          try { await adminApi.deleteMedia(deleting!.id); toast('Image deleted'); await reload(); }
          catch (e) { toast(toApiError(e).message, 'error'); }
        }} />
    </>
  );
}
