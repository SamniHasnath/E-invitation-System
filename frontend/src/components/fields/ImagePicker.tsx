import { useRef, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { Icon, MoreIcons } from '../ui/Icons';
import { assetUrl } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';

/** Where images come from: the customer's event photos, or a template's assets. */
export interface ImageSource {
  items: { id: string; url: string }[];
  upload: (file: File) => Promise<{ url: string }>;
  /** Admins may also paste an https URL. */
  allowUrl?: boolean;
  loading?: boolean;
}

export function ImagePicker({ open, onClose, source, multiple, selected, onPick }: {
  open: boolean; onClose: () => void; source: ImageSource; multiple?: boolean; selected: string[]; onPick: (urls: string[]) => void;
}) {
  const [picked, setPicked] = useState<string[]>(selected);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [lastOpen, setLastOpen] = useState(false);
  if (open !== lastOpen) {
    setLastOpen(open);
    if (open) { setPicked(selected); setError(null); }
  }

  const toggle = (u: string) => setPicked((p) => (multiple ? (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]) : [u]));

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    try {
      for (const f of Array.from(files)) {
        const m = await source.upload(f);
        setPicked((p) => (multiple ? [...p, m.url] : [m.url]));
      }
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="xl" title={multiple ? 'Choose photos' : 'Choose a photo'} description="Upload JPG, PNG or WebP images, then select them."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { onPick(picked); onClose(); }}>{multiple ? `Use ${picked.length} photo${picked.length === 1 ? '' : 's'}` : 'Use photo'}</Button></>}>
      <div className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} className="hidden" onChange={(e) => onFiles(e.target.files)} />
          <Button variant="secondary" loading={busy} loadingText="Uploading…" icon={<MoreIcons.Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Upload</Button>
          {source.allowUrl && (
            <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); if (/^https:\/\//.test(url)) { toggle(url); setUrl(''); } else setError('Enter a full https:// image link'); }}>
              <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste an https:// image URL" className="h-12 flex-1 rounded-full border border-beige bg-surface px-4 text-sm outline-none focus:border-gold" />
              <Button type="submit" variant="ghost">Add</Button>
            </form>
          )}
        </div>
        {source.loading ? (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="aspect-square animate-pulse rounded-xl bg-beige/50" />)}</div>
        ) : [...new Set([...source.items.map((i) => i.url), ...picked])].length === 0 ? (
          <p className="rounded-xl bg-ivory px-4 py-10 text-center text-sm text-muted">No photos yet — upload your first one.</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {[...new Set([...source.items.map((i) => i.url), ...picked])].map((u) => {
              const on = picked.includes(u);
              return (
                <button key={u} type="button" onClick={() => toggle(u)} className={`relative aspect-square overflow-hidden rounded-xl border-2 transition ${on ? 'border-gold ring-4 ring-gold/20' : 'border-transparent hover:border-beige-dark'}`} aria-pressed={on}>
                  <img src={assetUrl(u)} alt="" className="h-full w-full object-cover" />
                  {on && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-gold text-white"><Icon.Check className="h-3.5 w-3.5" /></span>}
                  {multiple && on && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 text-[11px] text-white">{picked.indexOf(u) + 1}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
