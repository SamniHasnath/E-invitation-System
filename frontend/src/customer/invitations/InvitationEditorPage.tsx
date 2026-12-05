import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { customerApi, type InvitationInput } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { copyText } from '../../utils/clipboard';
import { ErrorPanel } from '../../components/layout/DashboardParts';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Tabs } from '../../components/ui/Tabs';
import { Toggle, ColorField, Select } from '../../components/ui/Fields';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { MoreIcons, Icon } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FieldInput, cleanValue } from '../../components/fields/FieldInput';
import type { ImageSource } from '../../components/fields/ImagePicker';
import { DevicePreview } from '../../site/DevicePreview';
import { SiteEditContext } from '../../site/SiteEdit';
import { BODY_FONTS, HEADING_FONTS, type SitePayload, type SiteTheme } from '../../site/types';
import { resolveTheme } from '../../site/theme';
import { CheckoutModal } from './CheckoutModal';
import { formatDate, formatMoney } from '../../utils/format';
import { SECTION_LABELS, type FieldType, type InvitationDetail, type InvitationSettings } from '../../types/domain';

type Tab = 'content' | 'design' | 'sections' | 'rsvp';
const COLOR_KEYS: { key: keyof SiteTheme; label: string }[] = [
  { key: 'primary', label: 'Primary' }, { key: 'accent', label: 'Accent' }, { key: 'background', label: 'Background' }, { key: 'surface', label: 'Cards' }, { key: 'text', label: 'Text' },
];

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function InvitationEditorPage() {
  const { id = '' } = useParams();
  const toast = useToast();
  const detail = useFetch(() => customerApi.invitation(id), [id]);
  const [inv, setInv] = useState<InvitationDetail | null>(null);
  const [preview, setPreview] = useState<SitePayload | null>(null);
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [theme, setTheme] = useState<Partial<SiteTheme>>({});
  const [hidden, setHidden] = useState<Record<string, { hidden: boolean }>>({});
  const [settings, setSettings] = useState<InvitationSettings | null>(null);
  const [slug, setSlug] = useState('');
  const [slugStatus, setSlugStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('content');
  // A click on an empty photo frame in the preview opens that field here.
  const [openField, setOpenField] = useState<{ key: string; n: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [mobileView, setMobileView] = useState<'edit' | 'preview'>('edit');
  const media = useFetch(() => (inv ? customerApi.media(inv.event.id) : Promise.resolve([])), [inv?.event.id]);

  const hydrate = useCallback((d: InvitationDetail) => {
    setInv(d);
    setValues(d.values);
    setTheme(d.theme ?? {});
    setHidden(d.sectionOverrides ?? {});
    setSettings(d.settings);
    setSlug(d.slug);
    setSlugStatus(null);
  }, []);
  const refreshPreview = useCallback(() => customerApi.previewInvitation(id).then(setPreview), [id]);

  useEffect(() => { if (detail.data) hydrate(detail.data); }, [detail.data, hydrate]);
  useEffect(() => { void refreshPreview().catch(() => undefined); }, [refreshPreview]);

  const fieldTypes = useMemo(() => new Map((inv?.template.fields ?? []).map((f) => [f.key, f.type as FieldType])), [inv]);
  const siteEdit = useMemo(() => ({
    has: (key: string) => fieldTypes.has(key),
    open: (key: string) => {
      setTab('content');
      setMobileView('edit');
      setOpenField((o) => ({ key, n: (o?.n ?? 0) + 1 }));
    },
  }), [fieldTypes]);
  const changedValues = useMemo(() => {
    if (!inv) return {};
    return Object.fromEntries(Object.entries(values).filter(([k, v]) => fieldTypes.has(k) && !same(v, inv.values[k])).map(([k, v]) => [k, cleanValue(fieldTypes.get(k)!, v)]));
  }, [values, inv, fieldTypes]);
  const dirty = !!inv && (Object.keys(changedValues).length > 0 || !same(theme, inv.theme ?? {}) || !same(hidden, inv.sectionOverrides ?? {}) || !same(settings, inv.settings) || slug !== inv.slug);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const save = useCallback(async () => {
    if (!inv || !dirty || saving) return true;
    setSaving(true);
    setFormError(null);
    const body: InvitationInput = {};
    if (Object.keys(changedValues).length) body.values = changedValues;
    if (!same(theme, inv.theme ?? {})) body.theme = theme;
    if (!same(hidden, inv.sectionOverrides ?? {})) body.sectionOverrides = hidden;
    if (settings && !same(settings, inv.settings)) body.settings = settings;
    if (slug !== inv.slug) body.slug = slug;
    try {
      const next = await customerApi.updateInvitation(inv.id, body);
      hydrate(next);
      setErrors({});
      await refreshPreview();
      toast('Saved');
      return true;
    } catch (e) {
      const api = toApiError(e);
      setErrors(api.fieldErrors);
      setFormError(api.message);
      return false;
    } finally {
      setSaving(false);
    }
  }, [inv, dirty, saving, changedValues, theme, hidden, settings, slug, hydrate, refreshPreview, toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  async function publish() {
    if (!inv) return;
    if (dirty && !(await save())) return;
    // Editing is free; going live needs the one-time payment for this template.
    if (!inv.payment.paid) {
      if (inv.missingRequired.length) { setFormError(`Please fill in: ${inv.missingRequired.map((m) => m.label).join(', ')}.`); setTab('content'); return; }
      setCheckout(true);
      return;
    }
    setPublishing(true);
    try {
      const next = await customerApi.publishInvitation(inv.id);
      hydrate(next);
      toast('Your invitation website is live!');
    } catch (e) {
      const api = toApiError(e);
      setErrors(api.fieldErrors);
      setFormError(api.message);
      setTab('content');
    } finally {
      setPublishing(false);
    }
  }

  // Instant local preview: server payload + unsaved values/theme/hidden sections.
  const livePayload = useMemo<SitePayload | null>(() => {
    if (!preview || !inv) return null;
    return {
      ...preview,
      theme: resolveTheme({ ...inv.template.theme, ...theme }),
      values: { ...preview.values, ...values },
      sections: preview.sections.filter((s) => !hidden[s.id]?.hidden),
      rsvp: settings ? { ...preview.rsvp, ...settings } : preview.rsvp,
    };
  }, [preview, inv, values, theme, hidden, settings]);

  if (detail.error) return <ErrorPanel message={detail.error.message} onRetry={detail.reload} />;
  if (!inv || !settings) return <div className="h-[80vh] animate-pulse rounded-3xl bg-beige/40" />;

  const images: ImageSource = {
    items: (media.data ?? []).map((m) => ({ id: m.id, url: m.url })),
    loading: media.loading,
    upload: async (f) => { const m = await customerApi.uploadMedia(inv.event.id, f); await media.reload(); return m; },
  };
  const groups = inv.template.fields.reduce<Record<string, typeof inv.template.fields>>((acc, f) => {
    (acc[f.groupName ?? 'Details'] ??= []).push(f);
    return acc;
  }, {});
  const custom = inv.template.customization;
  const published = inv.status === 'PUBLISHED';

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link to="/customer/invitations" className="mb-2 inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> My invitation websites</Link>
          <h1 className="font-heading font-semibold text-2xl text-cocoa">{inv.event.title}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <StatusBadge kind="invitation" status={inv.status} /> {inv.template.name} · {inv.template.style}
            {dirty ? <span className="text-gold-dark">● Unsaved changes</span> : <span>All changes saved</span>}
            {inv.payment.price > 0 && (inv.payment.paid
              ? <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">Paid ✓</span>
              : <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs font-medium text-gold-dark">Free to edit · {formatMoney(inv.payment.price, inv.payment.currency)} to publish</span>)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void save()} loading={saving} disabled={!dirty}>Save draft</Button>
          <Button variant="secondary" icon={<MoreIcons.Copy className="h-4 w-4" />} onClick={async () => toast((await copyText(inv.url)) ? 'Invitation link copied' : 'Couldn’t copy the link')}>Copy URL</Button>
          {published ? (
            <>
              <a href={inv.url} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-beige bg-surface px-5 text-sm font-medium text-cocoa hover:border-gold"><MoreIcons.External className="h-4 w-4" /> View live</a>
              {dirty && <Button onClick={() => void save()} loading={saving}>Update invitation</Button>}
              <Button variant="ghost" onClick={() => setConfirmUnpublish(true)}>Unpublish</Button>
            </>
          ) : <Button onClick={publish} loading={publishing} icon={<MoreIcons.Globe className="h-4 w-4" />}>{inv.payment.paid ? 'Publish website' : `Pay ${formatMoney(inv.payment.price, inv.payment.currency)} & publish`}</Button>}
        </div>
      </div>

      {formError && <div className="mb-4"><Alert tone="error">{formError}</Alert></div>}
      {!published && inv.missingRequired.length > 0 && (
        <div className="mb-4"><Alert tone="info" title="Before you publish">Please fill in: {inv.missingRequired.map((m) => m.label).join(', ')}.</Alert></div>
      )}

      <div className="mb-4 flex gap-2 lg:hidden">
        {(['edit', 'preview'] as const).map((v) => (
          <button key={v} onClick={() => setMobileView(v)} className={`flex-1 rounded-full border px-4 py-2 text-sm capitalize ${mobileView === v ? 'border-brand bg-brand text-on-brand' : 'border-beige bg-surface text-cocoa-light'}`}>{v}</button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
        <div className={`${mobileView === 'preview' ? 'hidden lg:block' : ''} space-y-4`}>
          <Tabs<Tab> value={tab} onChange={setTab} tabs={[{ id: 'content', label: 'Content' }, { id: 'design', label: 'Design' }, { id: 'sections', label: 'Sections' }, { id: 'rsvp', label: 'RSVP & sharing' }]} />
          <div className="rounded-2xl border border-beige/80 bg-surface p-5 shadow-soft lg:max-h-[calc(100dvh-260px)] lg:overflow-y-auto">
            {tab === 'content' && (
              <div className="space-y-7">
                {Object.entries(groups).map(([group, fields]) => (
                  <fieldset key={group} className="space-y-4">
                    <legend className="mb-1 text-xs font-medium uppercase tracking-[0.2em] text-gold-dark">{group}</legend>
                    {fields.map((f) => (
                      <FieldInput key={f.key} field={{ ...f, type: f.type as FieldType }} value={values[f.key]} error={errors[f.key]} images={images} openRequest={openField?.key === f.key ? openField.n : 0}
                        onChange={(v) => { setValues((s) => ({ ...s, [f.key]: v })); setErrors((e) => ({ ...e, [f.key]: '' })); }} />
                    ))}
                  </fieldset>
                ))}
                <p className="text-xs text-muted">Sections without content are hidden automatically on your website.</p>
              </div>
            )}

            {tab === 'design' && (
              <div className="space-y-6">
                {!custom.colors && !custom.fonts && <Alert tone="info">This template’s design is fixed to keep it looking its best.</Alert>}
                {custom.colors && (
                  <div>
                    <p className="mb-3 text-sm font-medium text-cocoa">Colours</p>
                    <div className="grid grid-cols-2 gap-3">
                      {COLOR_KEYS.map((c) => (
                        <ColorField key={c.key} label={c.label} value={(theme[c.key] as string) ?? (inv.template.theme[c.key] as string)} onChange={(v) => setTheme((t) => ({ ...t, [c.key]: v }))} />
                      ))}
                    </div>
                  </div>
                )}
                {custom.fonts && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select label="Heading font" value={theme.headingFont ?? inv.template.theme.headingFont} onChange={(e) => setTheme((t) => ({ ...t, headingFont: e.target.value as SiteTheme['headingFont'] }))}>
                      {HEADING_FONTS.map((f) => <option key={f} value={f} style={{ fontFamily: f }}>{f}</option>)}
                    </Select>
                    <Select label="Body font" value={theme.bodyFont ?? inv.template.theme.bodyFont} onChange={(e) => setTheme((t) => ({ ...t, bodyFont: e.target.value as SiteTheme['bodyFont'] }))}>
                      {BODY_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
                    </Select>
                  </div>
                )}
                {(custom.colors || custom.fonts) && Object.keys(theme).length > 0 && (
                  <Button variant="ghost" onClick={() => setTheme({})}><MoreIcons.Refresh className="h-4 w-4" /> Reset to the template’s design</Button>
                )}
                {Object.keys(errors).some((k) => k.startsWith('theme.')) && <Alert tone="error">Some colours are invalid — use 6-digit hex values like #B8894D.</Alert>}
              </div>
            )}

            {tab === 'sections' && (
              <ul className="space-y-2">
                {inv.template.sections.filter((s) => s.type !== 'OPENING').map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-beige px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-cocoa">{SECTION_LABELS[s.type]}</p>
                      <p className="text-xs text-muted">{s.customerCanHide ? (hidden[s.id]?.hidden ? 'Hidden from your website' : 'Shown') : 'Always shown (set by the template)'}</p>
                    </div>
                    {s.customerCanHide ? (
                      <Toggle label={`Show ${SECTION_LABELS[s.type]}`} checked={!hidden[s.id]?.hidden} onChange={(on) => setHidden((h) => { const n = { ...h }; if (on) delete n[s.id]; else n[s.id] = { hidden: true }; return n; })} />
                    ) : <Icon.Shield className="h-4 w-4 text-muted" aria-label="Locked" />}
                  </li>
                ))}
                <p className="pt-2 text-xs text-muted">Re-shown sections appear in the preview after you save.</p>
              </ul>
            )}

            {tab === 'rsvp' && (
              <div className="space-y-6">
                <div>
                  <p className="mb-2 text-sm font-medium text-cocoa">Website address</p>
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-sm text-muted">/invite/</span>
                    <input value={slug} onChange={(e) => { setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')); setSlugStatus(null); }}
                      onBlur={async () => { if (slug === inv.slug) return; const r = await customerApi.checkSlug(slug, inv.id).catch(() => null); if (r) setSlugStatus({ ok: r.available, msg: r.available ? 'Available' : r.reason ?? 'Not available' }); }}
                      className="h-11 flex-1 rounded-xl border border-beige bg-surface px-3 text-sm text-cocoa outline-none focus:border-gold" aria-label="Website address" maxLength={60} />
                  </div>
                  {(slugStatus || errors.slug) && <p className={`mt-1.5 text-xs ${slugStatus?.ok ? 'text-success' : 'text-danger'}`}>{errors.slug ?? slugStatus?.msg}</p>}
                  {published && slug !== inv.slug && <p className="mt-1.5 text-xs text-gold-dark">Changing the address breaks links you have already shared.</p>}
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-medium text-cocoa">RSVP options</p>
                  {([
                    ['allowOpenRsvp', 'Anyone with the link can RSVP', 'Otherwise only guests with a personal link can reply'],
                    ['allowUpdates', 'Guests can change their reply', 'Until the RSVP deadline'],
                    ['collectAttendingCount', 'Ask how many are coming', null],
                    ['collectDietary', 'Ask for dietary requirements', null],
                    ['collectMessage', 'Allow a message to the hosts', null],
                  ] as [keyof InvitationSettings, string, string | null][]).map(([k, label, hint]) => (
                    <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-beige px-4 py-3">
                      <div><p className="text-sm text-cocoa">{label}</p>{hint && <p className="text-xs text-muted">{hint}</p>}</div>
                      <Toggle label={label} checked={settings[k] as boolean} onChange={(v) => setSettings({ ...settings, [k]: v })} />
                    </div>
                  ))}
                  <Select label="Open RSVP: maximum party size" value={String(settings.maxPartySize)} onChange={(e) => setSettings({ ...settings, maxPartySize: Number(e.target.value) })}>
                    {Array.from({ length: 20 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                  </Select>
                </div>
                {inv.payment.receipt && (
                  <div className="rounded-xl border border-beige p-4 text-sm">
                    <p className="font-medium text-cocoa">Payment receipt</p>
                    <p className="mt-1 text-muted">{formatMoney(inv.payment.receipt.amount, inv.payment.receipt.currency)} · {formatDate(inv.payment.receipt.createdAt)}{inv.payment.receipt.cardLast4 && ` · card ending ${inv.payment.receipt.cardLast4}`}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted">Ref {inv.payment.receipt.reference}{inv.payment.receipt.method === 'DEMO_CARD' && ' · demo payment'}</p>
                  </div>
                )}
                <div className="rounded-xl bg-ivory p-4 text-sm">
                  <p className="font-medium text-cocoa">Sharing</p>
                  <p className="mt-1 text-muted">{published ? `Live · ${inv.viewCount} views` : 'Publish to make your website public.'} Send personal links from <Link to={`/customer/events/${inv.event.id}?tab=guests`} className="font-medium text-gold-dark underline-offset-4 hover:underline">Guest management</Link> so replies are matched to each guest.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className={mobileView === 'edit' ? 'hidden lg:block' : ''}>
          {livePayload ? <SiteEditContext.Provider value={siteEdit}><DevicePreview payload={livePayload} height="calc(100dvh - 230px)" showOpening /></SiteEditContext.Provider> : <div className="h-[70vh] animate-pulse rounded-2xl bg-beige/40" />}
        </div>
      </div>

      {!published && (
        <div className="sticky bottom-3 z-10 mt-6 flex items-center justify-between gap-4 rounded-2xl bg-brand px-5 py-3 text-on-brand shadow-lift">
          <p className="min-w-0 truncate text-sm">{inv.template.name}</p>
          <div className="text-center">
            <p className="font-heading text-xl font-semibold">{inv.payment.price === 0 ? 'Free' : inv.payment.paid ? 'Paid ✓' : formatMoney(inv.payment.price, inv.payment.currency)}</p>
            <p className="text-[11px] uppercase tracking-[0.2em] text-on-brand/70">{inv.payment.paid ? 'ready to publish' : 'one-time · edit free'}</p>
          </div>
          <Button variant="gold" onClick={publish} loading={publishing}>Publish</Button>
        </div>
      )}

      <CheckoutModal invitation={inv} open={checkout} onClose={() => setCheckout(false)}
        onPaid={(next) => { hydrate(next); setCheckout(false); setFormError(null); toast('Payment received — your invitation website is live!'); }} />

      <ConfirmDialog open={confirmUnpublish} onClose={() => setConfirmUnpublish(false)} title="Unpublish your website?" confirmLabel="Unpublish" tone="danger"
        message="Guests will no longer be able to open the invitation or RSVP until you publish it again. Your content and responses are kept."
        onConfirm={async () => { hydrate(await customerApi.unpublishInvitation(inv.id)); toast('Website unpublished'); }} />
    </>
  );
}
