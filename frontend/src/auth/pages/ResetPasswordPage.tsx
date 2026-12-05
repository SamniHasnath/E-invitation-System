import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { authService } from '../services/authService';
import { PasswordField } from '../../components/ui/PasswordField';
import { PasswordStrength } from '../../components/ui/PasswordStrength';
import { Button, buttonClasses } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Spinner } from '../../components/ui/Spinner';
import { toApiError } from '../../services/api/errors';
import { validateConfirm, validateNewPassword } from '../../utils/validation';

type TokenState = 'checking' | 'valid' | 'invalid' | 'expired';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  // Read once, then strip the secret from the address bar / history.
  const [token] = useState(() => params.get('token') ?? '');
  const [tokenState, setTokenState] = useState<TokenState>(token ? 'checking' : 'invalid');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    window.history.replaceState(null, '', '/reset-password');
    let active = true;
    authService
      .validateResetToken(token)
      .then(() => active && setTokenState('valid'))
      .catch((err) => active && setTokenState(toApiError(err).code === 'TOKEN_EXPIRED' ? 'expired' : 'invalid'));
    return () => {
      active = false;
    };
  }, [token]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = { password: validateNewPassword(password), confirm: validateConfirm(password, confirm) };
    setErrors(next);
    if (next.password || next.confirm) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await authService.resetPassword(token, password, confirm);
      navigate('/login', { replace: true, state: { notice: 'Your password has been updated. Please sign in with your new password.' } });
    } catch (err) {
      const apiErr = toApiError(err);
      if (apiErr.code === 'TOKEN_EXPIRED') setTokenState('expired');
      else if (apiErr.code === 'TOKEN_INVALID') setTokenState('invalid');
      else if (apiErr.fieldErrors.password) setErrors({ password: apiErr.fieldErrors.password });
      else setFormError(apiErr.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (tokenState === 'checking') {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted" role="status">
        <Spinner className="h-4 w-4 text-gold" /> Checking your reset link…
      </div>
    );
  }

  if (tokenState !== 'valid') {
    const expired = tokenState === 'expired';
    return (
      <AuthForm
        eyebrow="Reset password"
        title={expired ? 'This link has expired' : 'This link isn’t valid'}
        subtitle={
          expired
            ? 'For your security, reset links expire after 30 minutes. Request a fresh one below.'
            : 'The link may be incomplete or already used. Request a new one to continue.'
        }
        footer={<Link to="/login" className="font-medium text-cocoa">Back to sign in</Link>}
      >
        <Link to="/forgot-password" className={buttonClasses('primary', true)}>
          Request a new link
        </Link>
      </AuthForm>
    );
  }

  return (
    <AuthForm title="Choose a new password" subtitle="Make it something memorable — and only yours." onSubmit={onSubmit}>
      {formError && <Alert tone="error">{formError}</Alert>}
      <div>
        <PasswordField label="New password" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} autoFocus />
        {password && <PasswordStrength password={password} />}
      </div>
      <PasswordField label="Confirm new password" name="confirmPassword" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
      <Alert tone="info">Updating your password will sign you out on all devices.</Alert>
      <Button type="submit" fullWidth loading={submitting} loadingText="Updating password…">
        Update password
      </Button>
    </AuthForm>
  );
}
