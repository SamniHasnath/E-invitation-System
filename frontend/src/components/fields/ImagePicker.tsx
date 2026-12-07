import { useRef, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { Icon, MoreIcons } from '../ui/Icons';
import { assetUrl } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { ANIME_STYLES, generateAnimeImage, type AnimeStyle } from '../../utils/animeStylizer';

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
  const [busyText, setBusyText] = useState('Uploading…');
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const [autoAnime, setAutoAnime] = useState(true);
  const [animeStyle, setAnimeStyle] = useState<AnimeStyle>('shinkai');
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
        setBusyText(autoAnime ? 'Uploading & generating anime art…' : 'Uploading…');
        const original = await source.upload(f);
        if (autoAnime) {
          const animeFile = await generateAnimeImage(f, animeStyle);
          const animeMedia = await source.upload(animeFile);
          setPicked((p) => (multiple ? [...p, animeMedia.url] : [animeMedia.url]));
        } else {
          setPicked((p) => (multiple ? [...p, original.url] : [original.url]));
        }
      }
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
      setBusyText('Uploading…');
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function convertExistingToAnime(imageUrl: string) {
    setBusy(true);
    setBusyText('Generating anime portrait…');
    setError(null);
    try {
      const animeFile = await generateAnimeImage(assetUrl(imageUrl) ?? imageUrl, animeStyle);
      const animeMedia = await source.upload(animeFile);
      setPicked((p) => (multiple ? [...p, animeMedia.url] : [animeMedia.url]));
    } catch (e) {
      setError(e instanceof Error ? e.message : toApiError(e).message);
    } finally {
      setBusy(false);
      setBusyText('Uploading…');
    }
  }

  return (
    <Modal open={open} onClose={onClose} size="xl" title={multiple ? 'Choose photos' : 'Choose a photo'} description="Upload real couple photos — optionally auto-convert them into anime-style portraits for your invitation."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { onPick(picked); onClose(); }}>{multiple ? `Use ${picked.length} photo${picked.length === 1 ? '' : 's'}` : 'Use photo'}</Button></>}>
      <div className="space-y-4">
        {error && <Alert tone="error">{error}</Alert>}

        <div className="rounded-2xl border border-gold/30 bg-ivory/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-cocoa">
              <input
                type="checkbox"
                checked={autoAnime}
                onChange={(e) => setAutoAnime(e.target.checked)}
                className="h-4 w-4 rounded border-beige accent-gold"
              />
              <span>Auto-generate Anime Style from uploaded photos</span>
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {ANIME_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.hint}
                  onClick={() => setAnimeStyle(s.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    animeStyle === s.id
                      ? 'bg-gold text-white shadow-sm'
                      : 'border border-beige bg-surface text-muted hover:text-cocoa'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            When enabled, your real photo is saved and an anime-styled portrait is automatically generated and selected for your invitation. You can also click <strong>✨ Anime</strong> on any existing photo below.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} className="hidden" onChange={(e) => onFiles(e.target.files)} />
          <Button variant="secondary" loading={busy} loadingText={busyText} icon={<MoreIcons.Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>
            {autoAnime ? 'Upload & Generate Anime' : 'Upload'}
          </Button>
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
          <p className="rounded-xl bg-ivory px-4 py-10 text-center text-sm text-muted">No photos yet — upload your first real photo to turn it into anime art.</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {[...new Set([...source.items.map((i) => i.url), ...picked])].map((u) => {
              const on = picked.includes(u);
              return (
                <div key={u} className={`group relative aspect-square overflow-hidden rounded-xl border-2 transition ${on ? 'border-gold ring-4 ring-gold/20' : 'border-transparent hover:border-beige-dark'}`}>
                  <button type="button" onClick={() => toggle(u)} className="h-full w-full" aria-pressed={on}>
                    <img src={assetUrl(u)} alt="" className="h-full w-full object-cover" />
                  </button>
                  {on && <span className="pointer-events-none absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-gold text-white"><Icon.Check className="h-3.5 w-3.5" /></span>}
                  {multiple && on && <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-full bg-black/60 px-2 text-[11px] text-white">{picked.indexOf(u) + 1}</span>}
                  {!busy && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); void convertExistingToAnime(u); }}
                      title={`Generate ${ANIME_STYLES.find((s) => s.id === animeStyle)?.label ?? 'Anime'} version`}
                      className="absolute bottom-1.5 right-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100 focus:opacity-100 hover:bg-gold"
                    >
                      ✨ Anime
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
