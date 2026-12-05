import { useEffect, useId, useRef, useState } from 'react';
import type { FieldType } from '../../types/domain';
import { assetUrl } from '../../services/api/domain';
import { toLocalInput, fromLocalInput } from '../../utils/dates';
import { Icon, MoreIcons } from '../ui/Icons';
import { ImagePicker, type ImageSource } from './ImagePicker';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  helpText?: string | null;
  placeholder?: string | null;
  isRequired?: boolean;
  options?: string[];
  validation?: { maxLength?: number; min?: number; max?: number };
}

const input = 'w-full rounded-xl border bg-surface px-4 text-[15px] text-cocoa outline-none transition-colors placeholder:text-muted/60 focus:border-gold focus:ring-4 focus:ring-gold/15';
const border = (e?: string) => (e ? 'border-danger/70' : 'border-beige');

type Item = { time?: string; endTime?: string; title?: string; subtitle?: string; description?: string; image?: string; url?: string; icon?: string };

/** Renders the right editor for a template field definition. Value is the raw JSON value. */
export function FieldInput({ field, value, onChange, error, images, openRequest = 0 }: {
  field: FieldDef; value: unknown; onChange: (v: unknown) => void; error?: string; images?: ImageSource;
  /** Bump to bring this field into view (and open the photo picker for image fields), e.g. from a click in the preview. */
  openRequest?: number;
}) {
  const id = useId();
  const [picker, setPicker] = useState(false);
  const [flash, setFlash] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!openRequest) return;
    rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1600);
    if ((field.type === 'IMAGE' || field.type === 'GALLERY') && images) setPicker(true);
    else document.getElementById(id)?.focus({ preventScroll: true });
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openRequest]);
  const str = typeof value === 'string' ? value : typeof value === 'number' ? String(value) : '';
  const max = field.validation?.maxLength;

  let control: React.ReactNode;
  switch (field.type) {
    case 'TEXTAREA':
      control = <textarea id={id} value={str} maxLength={max} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder ?? ''} className={`${input} ${border(error)} min-h-[110px] py-3 leading-relaxed`} />;
      break;
    case 'DATETIME':
      control = <input id={id} type="datetime-local" value={toLocalInput(str)} onChange={(e) => onChange(fromLocalInput(e.target.value))} className={`${input} ${border(error)} h-12`} />;
      break;
    case 'DATE':
    case 'TIME':
      control = <input id={id} type={field.type.toLowerCase()} value={str} onChange={(e) => onChange(e.target.value || null)} className={`${input} ${border(error)} h-12`} />;
      break;
    case 'NUMBER':
      control = <input id={id} type="number" value={str} min={field.validation?.min} max={field.validation?.max} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} className={`${input} ${border(error)} h-12`} />;
      break;
    case 'SELECT':
      control = (
        <select id={id} value={str} onChange={(e) => onChange(e.target.value || null)} className={`${input} ${border(error)} h-12`}>
          <option value="">— Choose —</option>
          {(field.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
      break;
    case 'COLOR':
      control = (
        <div className={`flex h-12 items-center gap-2 rounded-xl border bg-surface px-2 ${border(error)}`}>
          <input id={id} type="color" value={/^#[0-9a-fA-F]{6}$/.test(str) ? str : '#B8894D'} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-8 w-10 cursor-pointer rounded-lg border-0 bg-transparent p-0" />
          <input aria-label={`${field.label} hex`} value={str} maxLength={7} onChange={(e) => onChange(e.target.value)} className="w-full bg-transparent font-mono text-sm text-cocoa outline-none" placeholder="#B8894D" />
        </div>
      );
      break;
    case 'IMAGE':
    case 'GALLERY': {
      const urls = field.type === 'IMAGE' ? (str ? [str] : []) : Array.isArray(value) ? (value as string[]) : [];
      control = (
        <div>
          <div className="flex flex-wrap gap-2">
            {urls.map((u, i) => (
              <div key={u + i} className="group relative h-20 w-20 overflow-hidden rounded-xl border border-beige">
                <img src={assetUrl(u)} alt="" className="h-full w-full object-cover" />
                <button type="button" aria-label="Remove image" onClick={() => onChange(field.type === 'IMAGE' ? null : urls.filter((_, j) => j !== i))} className="absolute right-1 top-1 hidden h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white group-hover:flex focus:flex">×</button>
              </div>
            ))}
            {images ? (
              <button id={id} type="button" onClick={() => setPicker(true)} className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-beige-dark text-xs text-muted hover:border-gold hover:text-cocoa">
                <MoreIcons.Image className="h-5 w-5" />{urls.length ? (field.type === 'IMAGE' ? 'Change' : 'Add') : 'Choose'}
              </button>
            ) : <span className="text-xs text-muted">Images can be chosen after the template is saved.</span>}
          </div>
          {images && <ImagePicker open={picker} onClose={() => setPicker(false)} source={images} multiple={field.type === 'GALLERY'} selected={urls} onPick={(p) => onChange(field.type === 'IMAGE' ? p[0] ?? null : p)} />}
        </div>
      );
      break;
    }
    case 'LIST':
      control = <ListEditor items={Array.isArray(value) ? (value as Item[]) : []} onChange={onChange} images={images} kind={field.key === 'speakers' ? 'speakers' : field.key === 'sponsors' ? 'sponsors' : field.key === 'schedule' ? 'schedule' : field.key === 'socialLinks' ? 'links' : 'items'} />;
      break;
    default:
      control = (
        <input id={id} type={field.type === 'EMAIL' ? 'email' : field.type === 'URL' ? 'url' : field.type === 'PHONE' ? 'tel' : 'text'} value={str} maxLength={max}
          onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder ?? (field.type === 'URL' ? 'https://' : '')} className={`${input} ${border(error)} h-12`} />
      );
  }

  return (
    <div ref={rootRef} className={`-m-2 rounded-2xl p-2 transition-shadow duration-500 ${flash ? 'shadow-[0_0_0_3px_var(--color-gold)]' : ''}`}>
      <label htmlFor={id} className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-cocoa">
        <span>{field.label}{field.isRequired && <span className="ml-0.5 text-danger" aria-hidden="true">*</span>}</span>
        {max && typeof value === 'string' && <span className="text-[11px] font-normal text-muted">{value.length}/{max}</span>}
      </label>
      {control}
      {error ? <p role="alert" className="mt-1.5 text-[13px] text-danger">{error}</p> : field.helpText ? <p className="mt-1.5 text-[13px] text-muted">{field.helpText}</p> : null}
    </div>
  );
}

function ListEditor({ items, onChange, images, kind }: { items: Item[]; onChange: (v: unknown) => void; images?: ImageSource; kind: 'speakers' | 'sponsors' | 'schedule' | 'links' | 'items' }) {
  const people = kind === 'speakers';
  const sponsors = kind === 'sponsors';
  const set = (i: number, patch: Partial<Item>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: number) => {
    const next = [...items];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const [pickFor, setPickFor] = useState<number | null>(null);
  const small = 'h-10 w-full rounded-lg border border-beige bg-surface px-3 text-sm text-cocoa outline-none focus:border-gold';
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="rounded-xl border border-beige bg-ivory/40 p-3">
          <div className="grid gap-2 sm:grid-cols-[110px_1fr]">
            {people || sponsors || kind === 'schedule'
              ? <input aria-label={people ? 'Role' : sponsors ? 'Sponsor level' : 'Speaker'} placeholder={people ? 'Role / designation' : sponsors ? 'Level (Platinum, Gold…)': 'Speaker (optional)'} value={it.subtitle ?? ''} onChange={(e) => set(i, { subtitle: e.target.value })} className={small} />
              : kind === 'links' ? <input aria-label="Platform" placeholder="Platform (e.g. LinkedIn)" value={it.subtitle ?? ''} onChange={(e) => set(i, { subtitle: e.target.value })} className={small} />
              : <input aria-label="Time" placeholder="Time" value={it.time ?? ''} onChange={(e) => set(i, { time: e.target.value })} className={small} />}
            <input aria-label={people ? 'Name' : sponsors ? 'Company name' : kind === 'links' ? 'Platform name' : 'Title'} placeholder={people ? 'Full name' : sponsors ? 'Company name' : kind === 'links' ? 'Social platform' : 'Title'} value={it.title ?? ''} onChange={(e) => set(i, { title: e.target.value })} className={small} />
          </div>
          <textarea aria-label="Description" placeholder="Description (optional)" value={it.description ?? ''} onChange={(e) => set(i, { description: e.target.value })} className="mt-2 min-h-[56px] w-full rounded-lg border border-beige bg-surface px-3 py-2 text-sm text-cocoa outline-none focus:border-gold" />
          {kind === 'schedule' && <div className="mt-2 grid gap-2 sm:grid-cols-3"><input aria-label="Start time" placeholder="Start time" value={it.time ?? ''} onChange={(e) => set(i, { time: e.target.value })} className={small} /><input aria-label="End time" placeholder="End time (optional)" value={it.endTime ?? ''} onChange={(e) => set(i, { endTime: e.target.value })} className={small} /><input aria-label="Session icon" placeholder="Icon / emoji (optional)" value={it.icon ?? ''} onChange={(e) => set(i, { icon: e.target.value })} className={small} /></div>}
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(people || sponsors || kind === 'schedule') && images && (
                <button type="button" onClick={() => setPickFor(i)} className="flex items-center gap-2 rounded-full border border-beige px-3 py-1 text-xs text-cocoa-light hover:border-gold">
                  {it.image ? <img src={assetUrl(it.image)} alt="" className="h-5 w-5 rounded-full object-cover" /> : <MoreIcons.Image className="h-3.5 w-3.5" />} {kind === 'schedule' ? 'Session image' : 'Logo / photo'}
                </button>
              )}
            </div>
            <div className="flex gap-1">
              <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded-lg p-1.5 text-muted hover:bg-beige/50 disabled:opacity-30"><MoreIcons.Up className="h-4 w-4" /></button>
              <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="rounded-lg p-1.5 text-muted hover:bg-beige/50 disabled:opacity-30"><MoreIcons.Down className="h-4 w-4" /></button>
              <button type="button" aria-label="Remove item" onClick={() => onChange(items.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger"><MoreIcons.Trash className="h-4 w-4" /></button>
            </div>
          </div>
          {(people || sponsors || kind === 'links') && <input aria-label={sponsors ? 'Website link' : people ? 'Professional profile link' : 'Social link'} type="url" placeholder="https://… (optional)" value={it.url ?? ''} onChange={(e) => set(i, { url: e.target.value })} className={`${small} mt-2`} />}
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, {}])} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-beige-dark py-2.5 text-sm text-cocoa-light hover:border-gold hover:text-cocoa">
        <Icon.Plus className="h-4 w-4" /> Add {people ? 'speaker' : sponsors ? 'sponsor / partner' : kind === 'links' ? 'social link' : 'item'}
      </button>
      {images && pickFor !== null && (
        <ImagePicker open onClose={() => setPickFor(null)} source={images} selected={items[pickFor]?.image ? [items[pickFor].image!] : []} onPick={(p) => { set(pickFor, { image: p[0] }); }} />
      )}
    </div>
  );
}

/** Strips empty list rows before sending (the API rejects items without title/description). */
export function cleanValue(type: FieldType, v: unknown): unknown {
  if (type === 'LIST' && Array.isArray(v)) {
    return (v as Item[])
      .map((it) => Object.fromEntries(Object.entries(it).filter(([, x]) => typeof x === 'string' && x.trim() !== '')))
      .filter((it) => it.title || it.description);
  }
  if (typeof v === 'string' && v.trim() === '') return null;
  return v;
}
