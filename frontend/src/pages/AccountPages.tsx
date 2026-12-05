import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { profileApi } from '../services/api/domain';
import { toApiError } from '../services/api/errors';
import { useAuth } from '../auth/hooks/useAuth';
import { useTheme, type ThemePreference } from '../app/providers/ThemeProvider';
import { validateConfirm, validateNewPassword } from '../utils/validation';
import { formatDate } from '../utils/format';
import { PageHeader, Panel } from '../components/layout/DashboardParts';
import { TextField } from '../components/ui/TextField';
import { PasswordField } from '../components/ui/PasswordField';
import { PasswordStrength } from '../components/ui/PasswordStrength';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useToast } from '../components/ui/Toast';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.name ?? '');
  const [nameError, setNameError] = useState<string>();
  const [savingName, setSavingName] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});
  const [pwDone, setPwDone] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setNameError('Full name must be at least 2 characters');
    setSavingName(true);
    try {
      await profileApi.update(name.trim());
      await refreshUser();
      toast('Profile updated');
      setNameError(undefined);
    } catch (err) {
      setNameError(toApiError(err).fieldErrors.name ?? toApiError(err).message);
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!pw.current) errs.currentPassword = 'Enter your current password';
    const n = validateNewPassword(pw.next);
    if (n) errs.password = n;
    const c = validateConfirm(pw.next, pw.confirm);
    if (c) errs.confirmPassword = c;
    setPwErrors(errs);
    setPwDone(null);
    if (Object.keys(errs).length) return;
    setSavingPw(true);
    try {
      const r = await profileApi.changePassword(pw.current, pw.next, pw.confirm);
      setPwDone(r.message);
      setPw({ current: '', next: '', confirm: '' });
    } catch (err) {
      const api = toApiError(err);
      setPwErrors({ ...api.fieldErrors, form: api.message });
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Account" title="Profile" description="Your name and sign-in details." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your details">
          <form onSubmit={saveName} noValidate className="space-y-4">
            <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={nameError} maxLength={100} />
            <TextField label="Email" value={user?.email ?? ''} disabled hint="Contact support to change your email address." />
            <div className="flex flex-wrap gap-2 text-sm text-muted">
              <Badge tone="gold">{user?.role === 'ADMIN' ? 'Administrator' : 'Customer'}</Badge>
              <Badge tone={user?.emailVerified ? 'success' : 'warning'}>{user?.emailVerified ? 'Email verified' : 'Email not verified'}</Badge>
              <span>Member since {formatDate(user?.createdAt)}</span>
            </div>
            <div className="flex justify-end"><Button type="submit" loading={savingName} disabled={name.trim() === user?.name}>Save</Button></div>
          </form>
        </Panel>
        <Panel title="Change password">
          <form onSubmit={savePassword} noValidate className="space-y-4">
            {pwErrors.form && <Alert tone="error">{pwErrors.form}</Alert>}
            {pwDone && <Alert tone="success">{pwDone}</Alert>}
            <PasswordField label="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={pwErrors.currentPassword} autoComplete="current-password" />
            <div>
              <PasswordField label="New password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={pwErrors.password} autoComplete="new-password" />
              <PasswordStrength password={pw.next} />
            </div>
            <PasswordField label="Confirm new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={pwErrors.confirmPassword} autoComplete="new-password" />
            <p className="text-xs text-muted">Other devices are signed out when you change your password.</p>
            <div className="flex justify-end"><Button type="submit" loading={savingPw}>Change password</Button></div>
          </form>
        </Panel>
      </div>
    </>
  );
}

export function AccountSettingsPage() {
  const { preference, setPreference } = useTheme();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <PageHeader eyebrow="Account" title="Settings" description="Appearance and security." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Appearance">
          <p className="mb-3 text-sm text-muted">Dashboard theme. Invitation websites always use their own design.</p>
          <div className="inline-flex rounded-full border border-beige bg-surface p-1" role="radiogroup" aria-label="Theme">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((p) => (
              <button key={p} role="radio" aria-checked={preference === p} onClick={() => setPreference(p)} className={`rounded-full px-4 py-2 text-sm capitalize ${preference === p ? 'bg-brand text-on-brand' : 'text-cocoa-light hover:bg-ivory'}`}>{p}</button>
            ))}
          </div>
        </Panel>
        <Panel title="Sessions">
          <p className="mb-4 text-sm text-muted">Signed in on a shared or lost device? Sign out everywhere, including here.</p>
          <Button variant="secondary" onClick={() => setConfirm(true)}>Sign out of all devices</Button>
        </Panel>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} title="Sign out everywhere?" confirmLabel="Sign out all" tone="danger" message="You will need to sign in again on every device."
        onConfirm={async () => { await profileApi.logoutAll().catch(() => undefined); await logout(); navigate('/login', { replace: true, state: { notice: 'You have been signed out on all devices.' } }); }} />
    </>
  );
}
