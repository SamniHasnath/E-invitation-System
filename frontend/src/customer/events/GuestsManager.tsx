import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { customerApi, type GuestInput } from '../../services/api/domain';
import { toApiError } from '../../services/api/errors';
import { useFetch } from '../../utils/useFetch';
import { copyText } from '../../utils/clipboard';
import { formatDate } from '../../utils/format';
import { validateEmail } from '../../utils/validation';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { Select, TextArea } from '../../components/ui/Fields';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Alert } from '../../components/ui/Alert';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { useToast } from '../../components/ui/Toast';
import { ErrorPanel } from '../../components/layout/DashboardParts';
import { FilterSelect, SearchInput } from '../../components/ui/ListControls';
import { GUEST_INVITE_LABELS, RSVP_LABELS, SOURCE_LABELS, type Guest, type GuestInvitationStatus, type RsvpStatus } from '../../types/domain';

type Editing = { mode: 'add' } | { mode: 'edit'; guest: Guest } | null;

/** Parses "Name, email, party size[, group]" lines for bulk import. */
export function parseGuestLines(text: string): { guests: GuestInput[]; errors: string[] } {
  const guests: GuestInput[] = [];
  const errors: string[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const [name, email, size, group] = line.split(/[,\t;]/).map((s) => s.trim());
    if (!name) return errors.push(`Line ${i + 1}: missing name`);
    if (email && validateEmail(email)) return errors.push(`Line ${i + 1}: “${email}” isn’t a valid email`);
    const partySize = size ? Number(size) : 1;
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 20) return errors.push(`Line ${i + 1}: party size must be 1–20`);
    guests.push({ name, email: email || null, partySize, ...(group ? { groupName: group } : {}) });
  });
  return { guests, errors };
}

/** CSV with a header row (name, email, phone, group, party size) — column order free. Falls back to line format. */
export function parseGuestCsv(text: string): { guests: GuestInput[]; errors: string[] } {
  const rows = text.split(/\r?\n/).filter((r) => r.trim());
  const head = (rows[0] ?? '').toLowerCase().split(/[,;\t]/).map((h) => h.trim().replace(/^"|"$/g, ''));
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const nameI = col('name', 'guest', 'full name');
  if (nameI < 0) return parseGuestLines(text);
  const emailI = col('email', 'e-mail');
  const phoneI = col('phone', 'mobile', 'phone number');
  const companyI = col('company', 'company name', 'organization', 'organisation');
  const jobI = col('job title', 'job designation', 'designation', 'role');
  const groupI = col('group', 'side', 'table');
  const sizeI = col('party size', 'party', 'size', 'guests', 'seats');
  const guests: GuestInput[] = [];
  const errors: string[] = [];
  rows.slice(1).forEach((r, i) => {
    const c = r.split(/[,;\t]/).map((x) => x.trim().replace(/^"|"$/g, ''));
    const name = c[nameI];
    const email = emailI >= 0 ? c[emailI] : '';
    const size = sizeI >= 0 && c[sizeI] ? Number(c[sizeI]) : 1;
    if (!name) return errors.push(`Row ${i + 2}: missing name`);
    if (email && validateEmail(email)) return errors.push(`Row ${i + 2}: “${email}” isn’t a valid email`);
    if (!Number.isInteger(size) || size < 1 || size > 20) return errors.push(`Row ${i + 2}: party size must be 1–20`);
    guests.push({ name, email: email || null, phone: phoneI >= 0 ? c[phoneI] || null : null, ...(companyI >= 0 ? { companyName: c[companyI] || null } : {}), ...(jobI >= 0 ? { jobTitle: c[jobI] || null } : {}), groupName: groupI >= 0 ? c[groupI] || null : null, partySize: size });
  });
  return { guests, errors };
}

function exportCsv(guests: Guest[], name: string) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [['Name', 'Email', 'Phone', 'Company', 'Job title', 'Group', 'Party size', 'Table', 'RSVP', 'Attending', 'Dietary', 'Message', 'Invitation', 'Responded'].map(esc).join(',')]
    .concat(guests.map((g) => [g.name, g.email, g.phone, g.companyName, g.jobTitle, g.groupName, g.partySize, g.tableNumber, RSVP_LABELS[g.rsvpStatus], g.attendingCount, g.dietary, g.rsvpMessage, GUEST_INVITE_LABELS[g.invitationStatus], g.respondedAt ? formatDate(g.respondedAt) : ''].map(esc).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  a.download = `${name.replace(/[^\w-]+/g, '-')}-guests.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function GuestsManager({ eventId, eventTitle = 'event', hasWebsite }: { eventId: string; eventTitle?: string; hasWebsite: boolean }) {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => customerApi.guests(eventId), [eventId]);
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const list = guests ?? data ?? [];
  const [q, setQ] = useState('');
  const [rsvp, setRsvp] = useState('');
  const [inviteStatus, setInviteStatus] = useState('');
  const [group, setGroup] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Editing>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ kind: 'delete' | 'reset'; guest: Guest } | null>(null);

  const groups = useMemo(() => [...new Set(list.map((g) => g.groupName).filter(Boolean))] as string[], [list]);
  const shown = useMemo(
    () => list.filter((g) =>
      (!rsvp || g.rsvpStatus === rsvp) && (!inviteStatus || g.invitationStatus === inviteStatus) && (!group || (group === '__none' ? !g.groupName : g.groupName === group)) &&
      `${g.name} ${g.email ?? ''} ${g.phone ?? ''} ${g.companyName ?? ''} ${g.jobTitle ?? ''}`.toLowerCase().includes(q.toLowerCase())),
    [list, q, rsvp, inviteStatus, group],
  );
  const replace = (g: Guest) => setGuests(list.map((x) => (x.id === g.id ? g : x)));
  const allShownSelected = shown.length > 0 && shown.every((g) => selected.has(g.id));

  async function copy(g: Guest) {
    if (!g.inviteUrl) return toast('Create the invitation website first', 'error');
    const ok = await copyText(g.inviteUrl);
    toast(ok ? `Personal link for ${g.name} copied` : 'Couldn’t copy — select the link manually', ok ? 'success' : 'error');
    if (ok && !g.sentAt) {
      await customerApi.markSent(eventId, [g.id], true);
      void reload().then(() => setGuests(null));
    }
  }

  async function markSent(sent: boolean) {
    const ids = [...selected];
    const { updated } = await customerApi.markSent(eventId, ids, sent);
    toast(`${updated} guest${updated === 1 ? '' : 's'} marked as ${sent ? 'sent' : 'not sent'}`);
    setSelected(new Set());
    setGuests(null);
    await reload();
  }

  if (error) return <ErrorPanel message={error.message} onRetry={reload} />;

  const counts = { total: list.length, sent: list.filter((g) => g.invitationStatus !== 'NOT_SENT').length, viewed: list.filter((g) => g.invitationOpenedAt).length, responded: list.filter((g) => g.respondedAt).length };

  return (
    <div className="space-y-4">
      {!hasWebsite && <Alert tone="warning" title="Personal links appear once your website exists">You can prepare your guest list now.</Alert>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[['Guests', counts.total], ['Sent', counts.sent], ['Viewed', counts.viewed], ['Responded', counts.responded]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-beige/80 bg-surface px-4 py-3"><p className="text-xs text-muted">{k}</p><p className="font-heading font-semibold text-2xl text-cocoa">{v}</p></div>
        ))}
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap gap-2">
          <SearchInput value={q} onChange={setQ} placeholder="Search guests" label="Search guests" />
          <FilterSelect label="Filter by response" value={rsvp} onChange={setRsvp} options={[{ value: '', label: 'All responses' }, ...(Object.keys(RSVP_LABELS) as RsvpStatus[]).map((s) => ({ value: s, label: RSVP_LABELS[s] }))]} />
          <FilterSelect label="Filter by invitation status" value={inviteStatus} onChange={setInviteStatus} options={[{ value: '', label: 'Any invitation status' }, ...(Object.keys(GUEST_INVITE_LABELS) as GuestInvitationStatus[]).map((s) => ({ value: s, label: GUEST_INVITE_LABELS[s] }))]} />
          {groups.length > 0 && <FilterSelect label="Filter by group" value={group} onChange={setGroup} options={[{ value: '', label: 'All groups' }, ...groups.map((g) => ({ value: g, label: g })), { value: '__none', label: 'No group' }]} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => exportCsv(list, eventTitle)} disabled={!list.length}>Export CSV</Button>
          <Button variant="secondary" onClick={() => setBulkOpen(true)}>Import</Button>
          <Button icon={<Icon.Plus className="h-4 w-4" />} onClick={() => setEditing({ mode: 'add' })}>Add guest</Button>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-2.5 text-sm">
          <span className="font-medium text-cocoa">{selected.size} selected</span>
          <Button variant="secondary" className="h-9 px-4" onClick={() => markSent(true)}>Mark as sent</Button>
          <Button variant="ghost" className="h-9 px-4" onClick={() => markSent(false)}>Mark as not sent</Button>
          <button className="ml-auto text-xs text-muted hover:text-cocoa" onClick={() => setSelected(new Set())}>Clear</button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-beige/80 bg-surface shadow-soft">
        {loading ? (
          <div className="space-y-2 p-5">{[0, 1, 2].map((i) => <div key={i} className="h-10 animate-pulse rounded bg-beige/40" />)}</div>
        ) : list.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-heading font-semibold text-lg text-cocoa">No guests yet</p>
            <p className="mt-1 text-sm text-muted">Add guests one by one, or import a list. Guests who RSVP through your open link are added automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead className="border-b border-beige/70 bg-ivory/60 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="w-10 px-4 py-3"><input type="checkbox" aria-label="Select all shown guests" checked={allShownSelected} onChange={() => setSelected(allShownSelected ? new Set() : new Set(shown.map((g) => g.id)))} className="h-4 w-4 accent-[var(--color-brand)]" /></th>
                  <th className="px-4 py-3 font-medium">Guest</th>
                  <th className="px-4 py-3 font-medium">Group</th>
                  <th className="px-4 py-3 font-medium">Invitation</th>
                  <th className="px-4 py-3 font-medium">RSVP</th>
                  <th className="px-4 py-3 font-medium">Notes</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige/50">
                {shown.map((g) => (
                  <tr key={g.id} className={`hover:bg-ivory/40 ${selected.has(g.id) ? 'bg-gold/5' : ''}`}>
                    <td className="px-4 py-3"><input type="checkbox" aria-label={`Select ${g.name}`} checked={selected.has(g.id)} onChange={() => setSelected((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })} className="h-4 w-4 accent-[var(--color-brand)]" /></td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-cocoa">{g.name}</p>
                      <p className="text-xs text-muted">{[g.email, g.phone].filter(Boolean).join(' · ') || '—'}</p>
                      {(g.companyName || g.jobTitle) && <p className="text-xs text-muted">{[g.jobTitle, g.companyName].filter(Boolean).join(' · ')}</p>}
                      {g.source === 'OPEN_RSVP' && <p className="text-[11px] text-gold-dark">{SOURCE_LABELS.OPEN_RSVP}</p>}
                    </td>
                    <td className="px-4 py-3 text-cocoa-light">{g.groupName ?? '—'}<p className="text-xs text-muted">{g.partySize} {g.partySize === 1 ? 'seat' : 'seats'}{g.tableNumber ? ` · Table ${g.tableNumber}` : ''}</p></td>
                    <td className="px-4 py-3"><StatusBadge kind="guest" status={g.invitationStatus} />{g.invitationOpenedAt && <p className="mt-1 text-[11px] text-muted">Opened {formatDate(g.invitationOpenedAt)}</p>}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1"><StatusBadge kind="rsvp" status={g.rsvpStatus} />{g.rsvpStatus === 'ACCEPTED' && g.attendingCount ? <span className="text-xs text-muted">× {g.attendingCount}</span> : null}</span>
                      {g.respondedAt && <p className="mt-1 text-[11px] text-muted">{formatDate(g.respondedAt)}</p>}
                    </td>
                    <td className="max-w-[200px] px-4 py-3 text-xs text-cocoa-light">
                      {g.dietary && <p className="truncate" title={g.dietary}>🍽 {g.dietary}</p>}
                      {g.rsvpMessage && <p className="truncate italic" title={g.rsvpMessage}>“{g.rsvpMessage}”</p>}
                      {g.notes && <p className="truncate text-muted" title={g.notes}>{g.notes}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <IconBtn label={`Copy personal link for ${g.name}`} onClick={() => copy(g)} disabled={!g.inviteUrl}><MoreIcons.Link className="h-4 w-4" /></IconBtn>
                        <IconBtn label={`Edit ${g.name}`} onClick={() => setEditing({ mode: 'edit', guest: g })}><MoreIcons.Edit className="h-4 w-4" /></IconBtn>
                        <IconBtn label={`Reset link for ${g.name}`} onClick={() => setConfirm({ kind: 'reset', guest: g })} disabled={!g.inviteUrl}><MoreIcons.Refresh className="h-4 w-4" /></IconBtn>
                        <IconBtn label={`Remove ${g.name}`} onClick={() => setConfirm({ kind: 'delete', guest: g })} danger><MoreIcons.Trash className="h-4 w-4" /></IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-muted">No guests match your filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <GuestFormModal
        state={editing}
        groups={groups}
        onClose={() => setEditing(null)}
        onSave={async (input) => {
          if (editing?.mode === 'edit') {
            replace(await customerApi.updateGuest(eventId, editing.guest.id, input));
            toast('Guest updated');
          } else {
            setGuests([...list, await customerApi.addGuest(eventId, input)]);
            toast('Guest added');
          }
        }}
      />

      <ImportModal open={bulkOpen} onClose={() => setBulkOpen(false)} onSave={async (input) => {
        const added = await customerApi.addGuests(eventId, input);
        setGuests([...list, ...added]);
        toast(`${added.length} guests added`);
      }} />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        tone={confirm?.kind === 'delete' ? 'danger' : 'default'}
        title={confirm?.kind === 'delete' ? 'Remove guest?' : 'Create a new personal link?'}
        confirmLabel={confirm?.kind === 'delete' ? 'Remove' : 'Reset link'}
        message={confirm?.kind === 'delete'
          ? <>Remove <strong>{confirm.guest.name}</strong> and their response? Their personal link will stop working.</>
          : <>The link you already sent to <strong>{confirm?.guest.name}</strong> will stop working. Use this if a link was shared with the wrong person.</>}
        onConfirm={async () => {
          if (!confirm) return;
          if (confirm.kind === 'delete') {
            await customerApi.deleteGuest(eventId, confirm.guest.id);
            setGuests(list.filter((g) => g.id !== confirm.guest.id));
            toast('Guest removed');
          } else {
            const g = await customerApi.resetLink(eventId, confirm.guest.id);
            replace(g);
            if (g.inviteUrl) await copyText(g.inviteUrl);
            toast('New link created and copied');
          }
        }}
      />
    </div>
  );
}

function IconBtn({ label, onClick, children, danger, disabled }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} disabled={disabled} className={`rounded-lg p-2 transition-colors disabled:opacity-30 ${danger ? 'text-muted hover:bg-danger/10 hover:text-danger' : 'text-muted hover:bg-beige/50 hover:text-cocoa'}`}>
      {children}
    </button>
  );
}

function GuestFormModal({ state, groups, onClose, onSave }: { state: Editing; groups: string[]; onClose: () => void; onSave: (g: GuestInput) => Promise<void> }) {
  const g = state?.mode === 'edit' ? state.guest : null;
  const blank = { name: '', email: '', phone: '', companyName: '', jobTitle: '', groupName: '', partySize: '1', notes: '', tableNumber: '', rsvpStatus: 'PENDING' as RsvpStatus, attendingCount: '1', dietary: '' };
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);

  const key = state ? (g?.id ?? 'new') : null;
  if (key !== lastKey) {
    setLastKey(key);
    setErrors({});
    setForm(g ? {
      name: g.name, email: g.email ?? '', phone: g.phone ?? '', companyName: g.companyName ?? '', jobTitle: g.jobTitle ?? '', groupName: g.groupName ?? '', partySize: String(g.partySize), notes: g.notes ?? '', tableNumber: g.tableNumber ?? '',
      rsvpStatus: g.rsvpStatus, attendingCount: String(g.attendingCount ?? g.partySize), dietary: g.dietary ?? '',
    } : blank);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (form.email && validateEmail(form.email)) errs.email = 'Enter a valid email address';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const input: GuestInput = { name: form.name.trim(), email: form.email.trim() || null, phone: form.phone.trim() || null, companyName: form.companyName.trim() || null, jobTitle: form.jobTitle.trim() || null, groupName: form.groupName.trim() || null, partySize: Number(form.partySize), notes: form.notes.trim() || null, tableNumber: form.tableNumber.trim() || null };
      if (g) Object.assign(input, { rsvpStatus: form.rsvpStatus, attendingCount: form.rsvpStatus === 'ACCEPTED' ? Number(form.attendingCount) : null, dietary: form.dietary.trim() || null });
      await onSave(input);
      onClose();
    } catch (err) {
      const apiErr = toApiError(err);
      setErrors({ ...apiErr.fieldErrors, form: apiErr.message });
    } finally {
      setBusy(false);
    }
  }

  const size = Number(form.partySize);
  return (
    <Modal open={!!state} onClose={onClose} title={g ? `Edit ${g.name}` : 'Add a guest'} description={g ? 'You can also record a reply you received in person.' : 'Each guest gets their own personal invitation link.'}>
      <form noValidate onSubmit={submit} className="space-y-4">
        {errors.form && <Alert tone="error">{errors.form}</Alert>}
        <TextField label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} autoFocus placeholder="Dilani Fernando" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Email (optional)" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <TextField label="Phone (optional)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company / organization (optional)" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} maxLength={100} />
          <TextField label="Job designation (optional)" value={form.jobTitle} onChange={(e) => setForm({ ...form, jobTitle: e.target.value })} maxLength={100} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Group (optional)" value={form.groupName} onChange={(e) => setForm({ ...form, groupName: e.target.value })} list="guest-groups" placeholder="Bride’s family" maxLength={60} />
          <datalist id="guest-groups">{groups.map((x) => <option key={x} value={x} />)}</datalist>
          <Select label="Invitation admits" value={form.partySize} onChange={(e) => setForm({ ...form, partySize: e.target.value })}>
            {Array.from({ length: 10 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} {i ? 'people' : 'person'}</option>)}
          </Select>
        </div>
        {g && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Response" value={form.rsvpStatus} onChange={(e) => setForm({ ...form, rsvpStatus: e.target.value as RsvpStatus })}>
              {(Object.keys(RSVP_LABELS) as RsvpStatus[]).map((s) => <option key={s} value={s}>{RSVP_LABELS[s]}</option>)}
            </Select>
            {form.rsvpStatus === 'ACCEPTED' && (
              <Select label="Attending" value={form.attendingCount} onChange={(e) => setForm({ ...form, attendingCount: e.target.value })}>
                {Array.from({ length: size }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
              </Select>
            )}
            <TextField className="sm:col-span-2" label="Dietary requirements" value={form.dietary} onChange={(e) => setForm({ ...form, dietary: e.target.value })} maxLength={300} />
          </div>
        )}
        <TextField label="Table number (optional)" value={form.tableNumber} onChange={(e) => setForm({ ...form, tableNumber: e.target.value })} placeholder="e.g. 4 or Rose table" maxLength={20} hint="Shown to this guest on their personal invitation." />
        <TextField label="Private note (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Only you can see this" maxLength={300} />
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{g ? 'Save' : 'Add guest'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ImportModal({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (g: GuestInput[]) => Promise<void> }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const parsed = parseGuestCsv(text);

  async function submit() {
    if (!parsed.guests.length || parsed.errors.length) return;
    setBusy(true);
    setServerError(null);
    try {
      await onSave(parsed.guests);
      setText('');
      onClose();
    } catch (err) {
      setServerError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Import guests" size="lg"
      description="Paste one guest per line — name, email, party size, group — or upload a CSV with a header row (name, email, phone, group, party size)."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={submit} loading={busy} disabled={!parsed.guests.length || parsed.errors.length > 0}>Add {parsed.guests.length || ''} guest{parsed.guests.length === 1 ? '' : 's'}</Button></>}>
      <div className="space-y-3">
        {serverError && <Alert tone="error">{serverError}</Alert>}
        <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = ''; }} />
        <Button variant="secondary" icon={<MoreIcons.Upload className="h-4 w-4" />} onClick={() => fileRef.current?.click()}>Choose CSV file</Button>
        <TextArea label="Guest list" value={text} onChange={(e) => setText(e.target.value)} className="min-h-[200px] font-mono text-sm" placeholder={'Dilani Fernando, dilani@example.com, 2, Bride’s family\nKasun Jayasinghe\nIshara Wickrama, , 3, Friends'} />
        {parsed.guests.length > 0 && !parsed.errors.length && <p className="text-sm text-success">{parsed.guests.length} guests ready to import.</p>}
        {parsed.errors.length > 0 && (
          <Alert tone="error" title="Please fix these lines">
            <ul className="list-disc pl-4">{parsed.errors.slice(0, 6).map((e) => <li key={e}>{e}</li>)}</ul>
          </Alert>
        )}
      </div>
    </Modal>
  );
}
