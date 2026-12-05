import { useCallback, useEffect, useMemo, useState, type DragEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminApi } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel } from '../../components/layout/DashboardParts';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Tabs } from '../../components/ui/Tabs';
import { TextField } from '../../components/ui/TextField';
import { ColorField, Select, TextArea, Toggle } from '../../components/ui/Fields';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { FieldInput, cleanValue } from '../../components/fields/FieldInput';
import type { ImageSource } from '../../components/fields/ImagePicker';
import { ImagePicker } from '../../components/fields/ImagePicker';
import { DevicePreview } from '../../site/DevicePreview';
import { assetUrl } from '../../services/api/domain';
import { ANIMATION_LEVELS, BODY_FONTS, DECORATIONS, HEADING_FONTS, HERO_LAYOUTS, OPENINGS, RADII, type SiteTheme } from '../../site/types';
import { resolveTheme } from '../../site/theme';
import { THEME_PRESETS } from './themePresets';
import { fromTemplate, localPreview, move, newField, newSection, structureBody, type BuilderField, type BuilderSection, type BuilderState } from './builderModel';
import { CORE_FIELD_TYPES, FIELD_TYPE_LABELS, SECTION_LABELS, type AdminTemplate, type FieldType, type SectionType, type TemplateStatus } from '../../types/domain';

type Tab = 'general' | 'theme' | 'sections' | 'fields' | 'sample' | 'settings';
const SECTION_TYPES = Object.keys(SECTION_LABELS) as SectionType[];
const FIELD_TYPES = Object.keys(FIELD_TYPE_LABELS) as FieldType[];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function TemplateBuilderPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const { data, error, reload } = useFetch(() => adminApi.template(id), [id]);
  const cats = useFetch(() => adminApi.categories());
  const media = useFetch(() => adminApi.media({ templateId: id, pageSize: 100 }), [id]);
  const library = useFetch(() => adminApi.media({ scope: 'LIBRARY', pageSize: 100 }));
  const [tpl, setTpl] = useState<AdminTemplate | null>(null);
  const [state, setState] = useState<BuilderState | null>(null);
  const [saved, setSaved] = useState<BuilderState | null>(null);
  const [tab, setTab] = useState<Tab>('sections');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(true);

  const hydrate = useCallback((t: AdminTemplate) => { const s = fromTemplate(t); setTpl(t); setState(s); setSaved(s); }, []);
  useEffect(() => { if (data) hydrate(data); }, [data, hydrate]);

  const dirty = !!state && !!saved && !same(state, saved);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const category = cats.data?.find((c) => c.id === state?.categoryId) ?? null;
  const payload = useMemo(() => (state ? localPreview(state, category ? { slug: category.slug, name: category.name } : null) : null), [state, category]);
  const set = <K extends keyof BuilderState>(k: K, v: BuilderState[K]) => setState((s) => (s ? { ...s, [k]: v } : s));

  const save = useCallback(async () => {
    if (!state || !saved || !tpl || saving) return false;
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      if (!same(state.sections, saved.sections) || !same(state.fields, saved.fields)) await adminApi.saveStructure(tpl.id, structureBody(state));
      const keys = new Set(state.fields.map((f) => f.key));
      const types = new Map(state.fields.map((f) => [f.key, f.type]));
      const sample = Object.fromEntries(Object.entries(state.sampleData).filter(([k]) => keys.has(k)).map(([k, v]) => [k, cleanValue(types.get(k)!, v)]).filter(([, v]) => v !== null && !(Array.isArray(v) && !v.length)));
      const next = await adminApi.updateTemplate(tpl.id, {
        name: state.name, ...(state.slug !== tpl.slug ? { slug: state.slug } : {}), description: state.description || null, style: state.style || null,
        categoryId: state.categoryId || undefined, thumbnailUrl: state.thumbnailUrl, sortOrder: state.sortOrder, price: state.price, theme: state.theme, settings: state.settings, sampleData: sample,
      });
      hydrate(next);
      toast('Template saved');
      return true;
    } catch (e) {
      const api = toApiError(e);
      setErrors(api.fieldErrors);
      setFormError(api.message);
      return false;
    } finally {
      setSaving(false);
    }
  }, [state, saved, tpl, saving, hydrate, toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  async function setStatus(status: TemplateStatus) {
    if (dirty && !(await save())) return;
    try {
      hydrate(await adminApi.setTemplateStatus(id, status));
      toast(`Template ${status === 'PUBLISHED' ? 'published' : status.toLowerCase()}`);
    } catch (e) {
      setFormError(toApiError(e).message);
    }
  }

  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;
  if (!state || !tpl) return <div className="h-[80vh] animate-pulse rounded-3xl bg-beige/40" />;

  const images: ImageSource = {
    items: [...(media.data?.items ?? []), ...(library.data?.items ?? [])].map((m) => ({ id: m.id, url: m.url })),
    loading: media.loading,
    allowUrl: true,
    upload: async (f) => { const m = await adminApi.uploadMedia(f, 'TEMPLATE', id); await media.reload(); return m; },
  };
  const errorList = Object.entries(errors).filter(([, v]) => v);

  return (
    <>
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <Link to="/admin/templates" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> Template library</Link>
          <h1 className="font-heading font-semibold text-2xl text-cocoa">{state.name || 'Untitled template'}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <StatusBadge kind="template" status={tpl.status} /> {category?.name ?? 'No category'} · {state.sections.length} sections · {state.fields.length} fields · used by {tpl._count.invitations} website{tpl._count.invitations === 1 ? '' : 's'}
            {dirty ? <span className="text-gold-dark">● Unsaved changes</span> : <span>Saved</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => setShowPreview((p) => !p)}>{showPreview ? 'Hide preview' : 'Show preview'}</Button>
          <Button variant="secondary" onClick={() => void save()} loading={saving} disabled={!dirty}>Save</Button>
          {tpl.status === 'PUBLISHED'
            ? <Button variant="secondary" onClick={() => setStatus('INACTIVE')}>Deactivate</Button>
            : <Button onClick={() => setStatus('PUBLISHED')} icon={<MoreIcons.Globe className="h-4 w-4" />}>Publish</Button>}
          {tpl.status !== 'ARCHIVED' ? <Button variant="ghost" onClick={() => setStatus('ARCHIVED')}>Archive</Button> : <Button variant="ghost" onClick={() => setStatus('DRAFT')}>Restore</Button>}
        </div>
      </div>

      {formError && (
        <div className="mb-4"><Alert tone="error" title={formError}>{errorList.length > 0 && <ul className="mt-1 list-disc pl-4">{errorList.slice(0, 8).map(([k, v]) => <li key={k}><code className="text-xs">{k}</code>: {v}</li>)}</ul>}</Alert></div>
      )}
      {tpl._count.invitations > 0 && <div className="mb-4"><Alert tone="info">Changes to sections, fields and theme apply to the {tpl._count.invitations} customer website(s) using this template. Customers’ own content is never changed.</Alert></div>}

      <div className={`grid gap-6 ${showPreview ? '2xl:grid-cols-[minmax(0,560px)_1fr]' : ''}`}>
        <div className="space-y-4">
          <Tabs<Tab> value={tab} onChange={setTab} tabs={[
            { id: 'general', label: 'General' }, { id: 'theme', label: 'Theme' }, { id: 'sections', label: 'Sections', count: state.sections.length },
            { id: 'fields', label: 'Fields', count: state.fields.length }, { id: 'sample', label: 'Sample data' }, { id: 'settings', label: 'Customer & RSVP' },
          ]} />
          <div className="rounded-2xl border border-beige/80 bg-surface p-5 shadow-soft 2xl:max-h-[calc(100dvh-250px)] 2xl:overflow-y-auto">
            {tab === 'general' && <GeneralTab state={state} set={set} cats={cats.data ?? []} images={images} errors={errors} />}
            {tab === 'theme' && <ThemeTab theme={state.theme} onChange={(t) => set('theme', t)} />}
            {tab === 'sections' && <SectionsTab sections={state.sections} onChange={(s) => set('sections', s)} images={images} fieldKeys={state.fields.map((f) => f.key)} errors={errors} />}
            {tab === 'fields' && <FieldsTab fields={state.fields} onChange={(f) => set('fields', f)} images={images} errors={errors} />}
            {tab === 'sample' && (
              <div className="space-y-4">
                <p className="text-sm text-muted">Sample values appear only in previews (admin and customer catalogue) — never on customer websites. Dates default to ~3 months ahead.</p>
                {state.fields.filter((f) => f.isVisible && f.key).map((f) => (
                  <FieldInput key={f.uid} field={{ ...f, isRequired: false }} value={state.sampleData[f.key]} images={images} error={errors[f.key]} onChange={(v) => set('sampleData', { ...state.sampleData, [f.key]: v })} />
                ))}
              </div>
            )}
            {tab === 'settings' && <SettingsTab state={state} set={set} />}
          </div>
        </div>
        {showPreview && payload && <div><DevicePreview payload={payload} height="calc(100dvh - 240px)" /></div>}
      </div>
    </>
  );
}

// ======================================================================= tabs

function GeneralTab({ state, set, cats, images, errors }: { state: BuilderState; set: <K extends keyof BuilderState>(k: K, v: BuilderState[K]) => void; cats: { id: string; name: string }[]; images: ImageSource; errors: Record<string, string> }) {
  const [pick, setPick] = useState(false);
  return (
    <div className="space-y-4">
      <TextField label="Template name" value={state.name} onChange={(e) => set('name', e.target.value)} error={errors.name} maxLength={100} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Category" value={state.categoryId} onChange={(e) => set('categoryId', e.target.value)} error={errors.categoryId}>
          <option value="">— Choose —</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <TextField label="Style label" value={state.style} onChange={(e) => set('style', e.target.value)} placeholder="Floral Wedding" maxLength={60} />
        <TextField label="Slug" value={state.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} error={errors.slug} maxLength={100} />
        <TextField label="Sort order" type="number" min={0} value={String(state.sortOrder)} onChange={(e) => set('sortOrder', Number(e.target.value) || 0)} />
        <TextField label="Price to publish" type="number" min={0} max={1000000} value={String(state.price)} onChange={(e) => set('price', Math.max(0, Math.round(Number(e.target.value) || 0)))} error={errors.price}
          hint="Customers edit for free and pay this once to publish. 0 = free." />
      </div>
      <TextArea label="Description" value={state.description} onChange={(e) => set('description', e.target.value)} maxLength={500} hint="Shown on the template card in the catalogue." />
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-cocoa">Preview thumbnail</p>
        <div className="flex items-center gap-3">
          {state.thumbnailUrl ? <img src={assetUrl(state.thumbnailUrl)} alt="" className="h-20 w-28 rounded-xl object-cover" /> : <div className="flex h-20 w-28 items-center justify-center rounded-xl bg-ivory text-xs text-muted">Live preview</div>}
          <Button variant="secondary" onClick={() => setPick(true)}>Choose image</Button>
          {state.thumbnailUrl && <Button variant="ghost" onClick={() => set('thumbnailUrl', null)}>Use live preview</Button>}
        </div>
        <p className="mt-1.5 text-[13px] text-muted">Without an image, cards show a live miniature of the theme.</p>
        <ImagePicker open={pick} onClose={() => setPick(false)} source={images} selected={state.thumbnailUrl ? [state.thumbnailUrl] : []} onPick={(p) => set('thumbnailUrl', p[0] ?? null)} />
      </div>
    </div>
  );
}

function ThemeTab({ theme, onChange }: { theme: SiteTheme; onChange: (t: SiteTheme) => void }) {
  const set = (k: keyof SiteTheme, v: unknown) => onChange({ ...theme, [k]: v });
  const sel = (k: keyof SiteTheme, label: string, opts: readonly string[]) => (
    <Select label={label} value={String(theme[k])} onChange={(e) => set(k, e.target.value)}>{opts.map((o) => <option key={o} value={o}>{o}</option>)}</Select>
  );
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-medium text-cocoa">Start from a preset</p>
        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((p) => (
            <button key={p.name} type="button" onClick={() => onChange(resolveTheme({ ...theme, ...p.theme }))} className="flex items-center gap-2 rounded-full border border-beige px-3 py-1.5 text-xs text-cocoa-light hover:border-gold">
              <span className="flex"><span className="h-3 w-3 rounded-full" style={{ background: p.theme.primary }} /><span className="-ml-1 h-3 w-3 rounded-full" style={{ background: p.theme.accent }} /></span>{p.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium text-cocoa">Colours</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(['primary', 'accent', 'background', 'surface', 'text'] as const).map((k) => <ColorField key={k} label={k[0].toUpperCase() + k.slice(1)} value={theme[k]} onChange={(v) => set(k, v)} />)}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {sel('headingFont', 'Heading font', HEADING_FONTS)}
        {sel('bodyFont', 'Body font', BODY_FONTS)}
        {sel('decoration', 'Decoration', DECORATIONS)}
        {sel('heroLayout', 'Hero layout', HERO_LAYOUTS)}
        {sel('opening', 'Opening animation', OPENINGS)}
        {sel('animation', 'Animation level', ANIMATION_LEVELS)}
        {sel('radius', 'Corner style', RADII)}
      </div>
      <div className="space-y-2">
        {([['effects3d', '3D effects', 'Tilt cards, 3D envelope & gates'], ['darkMode', 'Dark design', 'Tells browsers the site is dark (for scrollbars and form controls)']] as const).map(([k, l, h]) => (
          <div key={k} className="flex items-center justify-between rounded-xl border border-beige px-4 py-3"><div><p className="text-sm text-cocoa">{l}</p><p className="text-xs text-muted">{h}</p></div><Toggle label={l} checked={theme[k]} onChange={(v) => set(k, v)} /></div>
        ))}
      </div>
    </div>
  );
}

function useDragList<T>(list: T[], onChange: (l: T[]) => void) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  return {
    over,
    props: (i: number) => ({
      draggable: true,
      onDragStart: (e: DragEvent) => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; },
      onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(i); },
      onDragLeave: () => setOver((o) => (o === i ? null : o)),
      onDrop: (e: DragEvent) => { e.preventDefault(); if (drag !== null && drag !== i) onChange(move(list, drag, i)); setDrag(null); setOver(null); },
      onDragEnd: () => { setDrag(null); setOver(null); },
    }),
  };
}

function Row({ title, subtitle, open, onToggle, actions, children, dragProps, highlight, dim }: { title: ReactNode; subtitle?: ReactNode; open: boolean; onToggle: () => void; actions: ReactNode; children: ReactNode; dragProps: object; highlight: boolean; dim?: boolean }) {
  return (
    <li className={`rounded-xl border bg-surface transition-colors ${highlight ? 'border-gold ring-2 ring-gold/20' : 'border-beige'} ${dim ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-2 px-3 py-2.5" {...dragProps}>
        <span className="cursor-grab text-muted" aria-hidden="true"><MoreIcons.Grip className="h-4 w-4" /></span>
        <button type="button" onClick={onToggle} className="min-w-0 flex-1 text-left" aria-expanded={open}>
          <p className="truncate text-sm font-medium text-cocoa">{title}</p>
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </button>
        <div className="flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      {open && <div className="space-y-4 border-t border-beige/70 px-4 py-4">{children}</div>}
    </li>
  );
}

const MoveBtns = ({ i, len, onMove }: { i: number; len: number; onMove: (to: number) => void }) => (
  <>
    <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => onMove(i - 1)} className="rounded-lg p-1.5 text-muted hover:bg-beige/50 disabled:opacity-30"><MoreIcons.Up className="h-4 w-4" /></button>
    <button type="button" aria-label="Move down" disabled={i === len - 1} onClick={() => onMove(i + 1)} className="rounded-lg p-1.5 text-muted hover:bg-beige/50 disabled:opacity-30"><MoreIcons.Down className="h-4 w-4" /></button>
  </>
);

function SectionsTab({ sections, onChange, images, fieldKeys, errors }: { sections: BuilderSection[]; onChange: (s: BuilderSection[]) => void; images: ImageSource; fieldKeys: string[]; errors: Record<string, string> }) {
  const [open, setOpen] = useState<string | null>(null);
  const [adding, setAdding] = useState<SectionType>('GALLERY');
  const dnd = useDragList(sections, onChange);
  const patch = (i: number, p: Partial<BuilderSection>) => onChange(sections.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const [bgPick, setBgPick] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Drag to reorder. Copy can use placeholders such as <code className="rounded bg-ivory px-1 text-xs">{'{{brideName}}'}</code> — available: {fieldKeys.slice(0, 12).map((k) => <code key={k} className="mr-1 rounded bg-ivory px-1 text-[11px]">{k}</code>)}</p>
      <ul className="space-y-2">
        {sections.map((s, i) => (
          <Row key={s.uid} dragProps={dnd.props(i)} highlight={dnd.over === i || Object.keys(errors).some((k) => k.startsWith(`sections.${i}.`))} dim={!s.isEnabled}
            open={open === s.uid} onToggle={() => setOpen(open === s.uid ? null : s.uid)}
            title={<>{i + 1}. {SECTION_LABELS[s.type]}</>} subtitle={s.title || 'Default heading'}
            actions={<>
              <MoveBtns i={i} len={sections.length} onMove={(to) => onChange(move(sections, i, to))} />
              <Toggle label={`Enable ${SECTION_LABELS[s.type]}`} checked={s.isEnabled} onChange={(v) => patch(i, { isEnabled: v })} />
              <button type="button" aria-label="Remove section" onClick={() => onChange(sections.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger"><MoreIcons.Trash className="h-4 w-4" /></button>
            </>}>
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label="Heading" value={s.title ?? ''} onChange={(e) => patch(i, { title: e.target.value })} maxLength={150} />
              <TextField label="Subtitle / eyebrow" value={s.subtitle ?? ''} onChange={(e) => patch(i, { subtitle: e.target.value })} maxLength={300} />
            </div>
            {['INTRO', 'STORY', 'GIFTS', 'FOOTER', 'DRESS_CODE'].includes(s.type) && (
              <TextArea label="Fallback copy" value={s.body ?? ''} onChange={(e) => patch(i, { body: e.target.value })} maxLength={2000} hint="Used when the customer leaves the matching field empty." />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Background" value={String(s.style.background ?? '')} onChange={(e) => patch(i, { style: { ...s.style, background: e.target.value || undefined } })} error={errors[`sections.${i}.style.background`]}>
                <option value="">Auto (alternating)</option>{['base', 'alt', 'accent', 'dark', 'image'].map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
              <Select label="Animation" value={String(s.style.animation ?? '')} onChange={(e) => patch(i, { style: { ...s.style, animation: e.target.value || undefined } })}>
                <option value="">Default</option>{['fade', 'rise', 'zoom', 'slide', 'none'].map((o) => <option key={o} value={o}>{o}</option>)}
              </Select>
              <Select label="Alignment" value={String(s.style.align ?? '')} onChange={(e) => patch(i, { style: { ...s.style, align: e.target.value || undefined } })}>
                <option value="">Centre</option><option value="left">Left</option>
              </Select>
              <Select label="Spacing" value={String(s.style.padding ?? '')} onChange={(e) => patch(i, { style: { ...s.style, padding: e.target.value || undefined } })}>
                <option value="">Medium</option><option value="sm">Compact</option><option value="lg">Spacious</option>
              </Select>
            </div>
            {s.style.background === 'image' && (
              <div className="flex items-center gap-3">
                {typeof s.style.backgroundImage === 'string' && <img src={assetUrl(s.style.backgroundImage)} alt="" className="h-14 w-20 rounded-lg object-cover" />}
                <Button variant="secondary" onClick={() => setBgPick(i)}>Background image</Button>
              </div>
            )}
            <div className="flex flex-wrap gap-4 text-sm text-cocoa">
              <label className="flex items-center gap-2"><Toggle label="Customers can hide" checked={s.customerCanHide} onChange={(v) => patch(i, { customerCanHide: v })} /> Customers can hide this section</label>
              {s.type === 'HERO' && <label className="flex items-center gap-2"><Toggle label="Show date" checked={s.config.showDate !== false} onChange={(v) => patch(i, { config: { ...s.config, showDate: v } })} /> Show date</label>}
              {s.type === 'HERO' && <label className="flex items-center gap-2"><Toggle label="Show logo" checked={!!s.config.showLogo} onChange={(v) => patch(i, { config: { ...s.config, showLogo: v } })} /> Show company logo</label>}
              {s.type === 'LOCATION' && <label className="flex items-center gap-2"><Toggle label="Embed map" checked={s.config.showMap !== false} onChange={(v) => patch(i, { config: { ...s.config, showMap: v } })} /> Embed Google map</label>}
            </div>
          </Row>
        ))}
      </ul>
      <div className="flex gap-2">
        <select aria-label="Section type to add" value={adding} onChange={(e) => setAdding(e.target.value as SectionType)} className="h-11 flex-1 rounded-full border border-beige bg-surface px-4 text-sm outline-none focus:border-gold">
          {SECTION_TYPES.map((t) => <option key={t} value={t}>{SECTION_LABELS[t]}</option>)}
        </select>
        <Button icon={<Icon.Plus className="h-4 w-4" />} onClick={() => { const s = newSection(adding); onChange([...sections, s]); setOpen(s.uid); }}>Add section</Button>
      </div>
      {bgPick !== null && <ImagePicker open onClose={() => setBgPick(null)} source={images} selected={[]} onPick={(p) => patch(bgPick, { style: { ...sections[bgPick].style, backgroundImage: p[0] } })} />}
    </div>
  );
}

function FieldsTab({ fields, onChange, images, errors }: { fields: BuilderField[]; onChange: (f: BuilderField[]) => void; images: ImageSource; errors: Record<string, string> }) {
  const [open, setOpen] = useState<string | null>(null);
  const dnd = useDragList(fields, onChange);
  const patch = (i: number, p: Partial<BuilderField>) => onChange(fields.map((f, j) => (j === i ? { ...f, ...p } : f)));
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Fields are the dynamic content of the website. Keys such as <code className="rounded bg-ivory px-1 text-xs">eventDate</code>, <code className="rounded bg-ivory px-1 text-xs">venue</code> or <code className="rounded bg-ivory px-1 text-xs">coverImage</code> are shared with the customer’s event.</p>
      <ul className="space-y-2">
        {fields.map((f, i) => {
          const core = CORE_FIELD_TYPES[f.key];
          const err = (k: string) => errors[`fields.${i}.${k}`];
          return (
            <Row key={f.uid} dragProps={dnd.props(i)} highlight={dnd.over === i || Object.keys(errors).some((k) => k.startsWith(`fields.${i}.`))} dim={!f.isVisible}
              open={open === f.uid} onToggle={() => setOpen(open === f.uid ? null : f.uid)}
              title={<>{f.label} {f.isRequired && <span className="text-danger">*</span>}</>}
              subtitle={<>{f.key || '(no key)'} · {FIELD_TYPE_LABELS[f.type]}{f.groupName ? ` · ${f.groupName}` : ''}{!f.isEditable ? ' · locked' : ''}</>}
              actions={<>
                <MoveBtns i={i} len={fields.length} onMove={(to) => onChange(move(fields, i, to))} />
                <button type="button" aria-label="Remove field" onClick={() => onChange(fields.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger"><MoreIcons.Trash className="h-4 w-4" /></button>
              </>}>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Label" value={f.label} onChange={(e) => patch(i, { label: e.target.value })} maxLength={80} error={err('label')} />
                <TextField label="Key" value={f.key} disabled={!f.isNew} onChange={(e) => { const key = e.target.value.replace(/[^a-zA-Z0-9_]/g, ''); patch(i, { key, ...(CORE_FIELD_TYPES[key] ? { type: CORE_FIELD_TYPES[key] } : {}) }); }} error={err('key')} hint={f.isNew ? 'Letters, numbers and _; cannot change after saving' : 'Fixed (customer content uses it)'} />
                <Select label="Type" value={f.type} disabled={!!core} onChange={(e) => patch(i, { type: e.target.value as FieldType, defaultValue: null })} error={err('type')} hint={core ? 'Bound to the event' : undefined}>
                  {FIELD_TYPES.map((t) => <option key={t} value={t}>{FIELD_TYPE_LABELS[t]}</option>)}
                </Select>
                <TextField label="Group" value={f.groupName ?? ''} onChange={(e) => patch(i, { groupName: e.target.value })} placeholder="When & where" maxLength={50} />
                <TextField label="Help text" value={f.helpText ?? ''} onChange={(e) => patch(i, { helpText: e.target.value })} maxLength={200} />
                <TextField label="Placeholder" value={f.placeholder ?? ''} onChange={(e) => patch(i, { placeholder: e.target.value })} maxLength={150} />
              </div>
              {f.type === 'SELECT' && <TextField label="Options (comma separated)" value={f.options.join(', ')} onChange={(e) => patch(i, { options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean) })} error={err('options')} />}
              <div className="grid gap-3 sm:grid-cols-2">
                {['TEXT', 'TEXTAREA', 'EMAIL', 'PHONE'].includes(f.type) && (
                  <>
                    <TextField label="Min length" type="number" min={0} value={f.validation.minLength ?? ''} onChange={(e) => patch(i, { validation: { ...f.validation, minLength: e.target.value === '' ? undefined : Number(e.target.value) } })} />
                    <TextField label="Max length" type="number" min={1} value={f.validation.maxLength ?? ''} onChange={(e) => patch(i, { validation: { ...f.validation, maxLength: e.target.value === '' ? undefined : Number(e.target.value) } })} />
                  </>
                )}
                {['NUMBER', 'GALLERY', 'LIST'].includes(f.type) && (
                  <>
                    {f.type === 'NUMBER' && <TextField label="Minimum" type="number" value={f.validation.min ?? ''} onChange={(e) => patch(i, { validation: { ...f.validation, min: e.target.value === '' ? undefined : Number(e.target.value) } })} />}
                    <TextField label={f.type === 'NUMBER' ? 'Maximum' : 'Maximum items'} type="number" value={f.validation.max ?? ''} onChange={(e) => patch(i, { validation: { ...f.validation, max: e.target.value === '' ? undefined : Number(e.target.value) } })} />
                  </>
                )}
              </div>
              <FieldInput field={{ ...f, label: 'Default value', isRequired: false }} value={f.defaultValue} images={images} error={err('defaultValue')} onChange={(v) => patch(i, { defaultValue: v })} />
              <div className="flex flex-wrap gap-4 text-sm text-cocoa">
                <label className="flex items-center gap-2"><Toggle label="Required" checked={f.isRequired} onChange={(v) => patch(i, { isRequired: v })} /> Required to publish</label>
                <label className="flex items-center gap-2"><Toggle label="Editable by customer" checked={f.isEditable} onChange={(v) => patch(i, { isEditable: v })} /> Editable by customer</label>
                <label className="flex items-center gap-2"><Toggle label="Visible" checked={f.isVisible} onChange={(v) => patch(i, { isVisible: v })} /> Visible on website</label>
              </div>
            </Row>
          );
        })}
      </ul>
      <Button variant="secondary" icon={<Icon.Plus className="h-4 w-4" />} onClick={() => { const f = newField(); onChange([...fields, f]); setOpen(f.uid); }}>Add field</Button>
    </div>
  );
}

function SettingsTab({ state, set }: { state: BuilderState; set: <K extends keyof BuilderState>(k: K, v: BuilderState[K]) => void }) {
  const c = state.settings.customer;
  const r = state.settings.rsvp;
  const setC = (k: keyof typeof c, v: boolean) => set('settings', { ...state.settings, customer: { ...c, [k]: v } });
  const setR = (k: keyof typeof r, v: boolean | number) => set('settings', { ...state.settings, rsvp: { ...r, [k]: v } });
  const toggle = (label: string, hint: string, checked: boolean, on: (v: boolean) => void) => (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-beige px-4 py-3"><div><p className="text-sm text-cocoa">{label}</p><p className="text-xs text-muted">{hint}</p></div><Toggle label={label} checked={checked} onChange={on} /></div>
  );
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium text-cocoa">What customers may change</p>
        {toggle('Colours', 'Primary, accent, background, card and text colours', c.colors, (v) => setC('colors', v))}
        {toggle('Fonts', 'Heading and body fonts', c.fonts, (v) => setC('fonts', v))}
        {toggle('Optional sections', 'Show / hide sections marked “customers can hide”', c.sections, (v) => setC('sections', v))}
        <p className="text-xs text-muted">Layout, decoration, animations and section order always stay as designed.</p>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-medium text-cocoa">RSVP defaults (customers can adjust these)</p>
        {toggle('Open RSVP', 'Anyone with the link can reply (by name + email)', r.allowOpenRsvp, (v) => setR('allowOpenRsvp', v))}
        {toggle('Ask how many are coming', 'Number attending', r.collectAttendingCount, (v) => setR('collectAttendingCount', v))}
        {toggle('Dietary requirements', 'Free-text field', r.collectDietary, (v) => setR('collectDietary', v))}
        {toggle('Message to the hosts', 'Free-text field', r.collectMessage, (v) => setR('collectMessage', v))}
        <Select label="Maximum party size (open RSVP)" value={String(r.maxPartySize)} onChange={(e) => setR('maxPartySize', Number(e.target.value))}>
          {Array.from({ length: 20 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
        </Select>
      </div>
    </div>
  );
}
