import { useState, type FormEvent } from 'react';
import { adminApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { ColorField, TextArea, Toggle } from '../../components/ui/Fields';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert } from '../../components/ui/Alert';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import type { Category } from '../../types/domain';

export function AdminCategoriesPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => adminApi.categories());
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  return (
    <>
      <PageHeader
        eyebrow="Admin console"
        title="Invitation categories"
        description="The five main categories (Wedding, Birthday, Engagement, Anniversary, Corporate) are protected. You can add your own as well."
        actions={<Button icon={<Icon.Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>New category</Button>}
      />
      {error && <ErrorPanel message={error.message} onRetry={reload} />}
      <div className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-beige/70 bg-ivory/60 text-xs uppercase tracking-wider text-muted">
              <tr><th className="px-6 py-3 font-medium">Category</th><th className="px-6 py-3 font-medium">Templates</th><th className="px-6 py-3 font-medium">Order</th><th className="px-6 py-3 font-medium">Visible</th><th className="px-6 py-3 text-right font-medium">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-beige/50">
              {loading && <tr><td colSpan={5} className="px-6 py-4"><div className="h-5 animate-pulse rounded bg-beige/40" /></td></tr>}
              {!loading && data?.length === 0 && <tr><td colSpan={5} className="px-6 py-14 text-center text-muted">No categories yet.</td></tr>}
              {data?.map((c) => (
                <tr key={c.id} className="hover:bg-ivory/50">
                  <td className="px-6 py-4">
                    <p className="flex items-center gap-2 font-medium text-cocoa">
                      <span className="h-3 w-3 rounded-full" style={{ background: c.display?.accent ?? 'var(--color-beige)' }} aria-hidden="true" />
                      {c.name} {c.isSystem && <Badge tone="gold">System</Badge>}
                    </p>
                    <p className="text-xs text-muted">/{c.slug}{c.description ? ` · ${c.description}` : ''}</p>
                  </td>
                  <td className="px-6 py-4 text-cocoa-light">{c._count?.templates ?? 0}</td>
                  <td className="px-6 py-4 text-cocoa-light">{c.sortOrder}</td>
                  <td className="px-6 py-4">
                    <Toggle label={`Show ${c.name} to customers`} checked={c.isActive} disabled={c.isSystem} onChange={async (v) => { await adminApi.updateCategory(c.id, { isActive: v }); toast(v ? 'Category visible' : 'Category hidden'); reload(); }} />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-end gap-1">
                      <button className="rounded-lg p-2 text-muted hover:bg-beige/50 hover:text-cocoa" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}><MoreIcons.Edit className="h-4 w-4" /></button>
                      <button className="rounded-lg p-2 text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-30" aria-label={`Delete ${c.name}`} disabled={c.isSystem} title={c.isSystem ? 'System categories cannot be deleted' : undefined} onClick={() => setDeleting(c)}><MoreIcons.Trash className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <CategoryModal value={editing} onClose={() => setEditing(null)} onSaved={() => { toast('Category saved'); reload(); }} />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        tone="danger"
        title="Delete category?"
        confirmLabel="Delete"
        message={<>Delete <strong>{deleting?.name}</strong>? Its {deleting?._count?.templates ?? 0} template(s) stay available, just uncategorised.</>}
        onConfirm={async () => { await adminApi.deleteCategory(deleting!.id); toast('Category deleted'); reload(); }}
      />
    </>
  );
}

function CategoryModal({ value, onClose, onSaved }: { value: Category | 'new' | null; onClose: () => void; onSaved: () => void }) {
  const c = value && value !== 'new' ? value : null;
  const [form, setForm] = useState({ name: '', slug: '', description: '', sortOrder: '0', isActive: true, accent: '#B8894D', tagline: '' });
  const [key, setKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const k = value ? (c?.id ?? 'new') : null;
  if (k !== key) {
    setKey(k);
    setErrors({});
    setForm({ name: c?.name ?? '', slug: c?.slug ?? '', description: c?.description ?? '', sortOrder: String(c?.sortOrder ?? 0), isActive: c?.isActive ?? true, accent: c?.display?.accent ?? '#B8894D', tagline: c?.display?.tagline ?? '' });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return setErrors({ name: 'Name is required' });
    setBusy(true);
    try {
      const body = {
        name: form.name.trim(), description: form.description.trim() || undefined, sortOrder: Number(form.sortOrder) || 0,
        ...(c?.isSystem ? {} : { isActive: form.isActive, ...(form.slug.trim() ? { slug: form.slug.trim() } : {}) }),
        display: { accent: form.accent, ...(form.tagline.trim() ? { tagline: form.tagline.trim() } : {}) },
      };
      if (c) await adminApi.updateCategory(c.id, body);
      else await adminApi.createCategory(body);
      onSaved();
      onClose();
    } catch (err) {
      const a = toApiError(err);
      setErrors({ ...a.fieldErrors, form: a.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={!!value} onClose={onClose} title={c ? `Edit ${c.name}` : 'New category'}>
      <form noValidate onSubmit={submit} className="space-y-4">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Slug (optional)" value={form.slug} disabled={c?.isSystem} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} error={errors.slug} hint={c?.isSystem ? 'Fixed for system categories' : 'Generated from the name if empty'} />
          <TextField label="Sort order" type="number" min={0} value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
        </div>
        <TextArea label="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} />
        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField label="Accent colour" value={form.accent} onChange={(v) => setForm({ ...form, accent: v })} />
          <TextField label="Tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} maxLength={80} placeholder="Begin your forever" />
        </div>
        {!c?.isSystem && <label className="flex items-center gap-3 text-sm text-cocoa"><Toggle label="Visible to customers" checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} /> Visible to customers</label>}
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>Save</Button>
        </div>
      </form>
    </Modal>
  );
}

