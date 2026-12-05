import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { TextField } from '../../components/ui/TextField';
import { PasswordField } from '../../components/ui/PasswordField';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { toApiError } from '../../services/api/errors';
import { validateEmail } from '../../utils/validation';
import { safeRedirect } from '../../utils/roles';
import { DEMO_ACCOUNTS, DEMO_LOGIN_ENABLED, type DemoAccount } from '../demoAccounts';

interface FormErrors {
  email?: string;
  password?: string;
}

type Banner = { tone: 'error' | 'warning' | 'success' | 'info'; title?: string; message: string; showResend?: boolean };

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as { from?: string; notice?: string };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [banner, setBanner] = useState<Banner | null>(state.notice ? { tone: 'success', message: state.notice } : null);
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const validate = (): FormErrors => ({
    email: validateEmail(email),
    password: password ? undefined : 'Password is required',
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (next.email || next.password) return;
    await signIn(email.trim(), password);
  }

  /** One-click sign-in with a public demo account (demo deployments only). */
  async function signInAsDemo(account: DemoAccount) {
    setEmail(account.email);
    setPassword(account.password);
    setErrors({});
    await signIn(account.email, account.password);
  }

  async function signIn(emailValue: string, passwordValue: string) {
    setSubmitting(true);
    setBanner(null);
    try {
      // The server decides the role; we only route on what it returns.
      const user = await login(emailValue, passwordValue);
      setSucceeded(true);
      navigate(safeRedirect(state.from, user.role), { replace: true });
    } catch (err) {
      const apiErr = toApiError(err);
      setPassword('');
      switch (apiErr.code) {
        case 'INVALID_CREDENTIALS':
          setBanner({ tone: 'error', title: 'We couldn’t sign you in', message: 'The email or password is incorrect. Please try again.' });
          break;
        case 'ACCOUNT_DISABLED':
          setBanner({ tone: 'error', title: 'Account disabled', message: 'This account has been disabled. Please contact support for help.' });
          break;
        case 'EMAIL_NOT_VERIFIED':
          setBanner({ tone: 'warning', title: 'Please verify your email', message: 'Confirm your email address to finish setting up your account.', showResend: true });
          break;
        case 'RATE_LIMITED':
          setBanner({ tone: 'warning', message: apiErr.message });
          break;
        case 'VALIDATION_FAILED':
          setErrors({ email: apiErr.fieldErrors.email, password: apiErr.fieldErrors.password });
          break;
        default:
          setBanner({ tone: 'error', message: apiErr.message });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthForm
      title="Welcome Back"
      titleSuffix="👋"
      subtitle="Today is a new day for a new celebration. Sign in to manage your weddings, birthdays, engagements, anniversaries and corporate events."
      onSubmit={onSubmit}
      footer={
        <>
          Don&rsquo;t have an account?{' '}
          <Link to="/register" className="font-medium text-brand underline decoration-gold/60 underline-offset-4 hover:decoration-gold">
            Sign up
          </Link>
        </>
      }
    >
      {banner && (
        <Alert tone={banner.tone} title={banner.title}>
          {banner.message}
          {banner.showResend && (
            <>
              {' '}
              <Link to={`/verify-email?email=${encodeURIComponent(email.trim())}`} className="font-medium underline underline-offset-2">
                Resend verification email
              </Link>
            </>
          )}
        </Alert>
      )}

      <TextField
        label="Email address"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={() => email && setErrors((p) => ({ ...p, email: validateEmail(email) }))}
        error={errors.email}
        autoFocus
      />

      <div>
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <div className="mt-2 flex justify-end">
          <Link to="/forgot-password" className="text-[13px] text-muted transition-colors hover:text-cocoa">
            Forgot password?
          </Link>
        </div>
      </div>

      <Button type="submit" fullWidth loading={submitting || succeeded} loadingText={succeeded ? 'Welcome back…' : 'Signing in…'}>
        Sign In
      </Button>

      {DEMO_LOGIN_ENABLED && (
        <div className="rounded-2xl border border-dashed border-gold/60 bg-ivory/60 p-4" aria-labelledby="demo-access-title">
          <p id="demo-access-title" className="text-xs font-medium uppercase tracking-[0.2em] text-gold">
            Demo access
          </p>
          <p className="mt-1 text-[13px] text-muted">Explore without signing up. Demo data may be reset at any time.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.role}
                type="button"
                disabled={submitting || succeeded}
                onClick={() => signInAsDemo(account)}
                className="rounded-xl border border-beige bg-surface px-3 py-2.5 text-left transition-colors hover:border-gold disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="block text-sm font-medium text-cocoa">{account.label}</span>
                <span className="mt-0.5 block text-xs text-muted">{account.description}</span>
                <span className="mt-1 block truncate font-mono text-[11px] text-muted">{account.email}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthForm>
  );
}
