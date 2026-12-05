import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { authService } from '../services/authService';
import { TextField } from '../../components/ui/TextField';
import { Button, buttonClasses } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Spinner } from '../../components/ui/Spinner';
import { toApiError } from '../../services/api/errors';
import { validateEmail } from '../../utils/validation';

type State = 'verifying' | 'verified' | 'expired' | 'invalid' | 'resend';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const [token] = useState(() => params.get('token') ?? '');
  const [state, setState] = useState<State>(token ? 'verifying' : 'resend');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return; // guard against StrictMode double-invoke
    started.current = true;
    window.history.replaceState(null, '', '/verify-email');
    authService
      .verifyEmail(token)
      .then((res) => {
        setMessage(res.message);
        setState('verified');
      })
      .catch((err) => setState(toApiError(err).code === 'TOKEN_EXPIRED' ? 'expired' : 'invalid'));
  }, [token]);

  if (state === 'verifying') {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted" role="status">
        <Spinner className="h-4 w-4 text-gold" /> Verifying your email…
      </div>
    );
  }

  if (state === 'verified') {
    return (
      <AuthForm eyebrow="Email confirmed" title="You’re verified" subtitle={message}>
        <Link to="/login" className={buttonClasses('primary', true)}>
          Continue to sign in
        </Link>
      </AuthForm>
    );
  }

  return <ResendForm initialEmail={params.get('email') ?? ''} reason={state} />;
}

function ResendForm({ initialEmail, reason }: { initialEmail: string; reason: State }) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setSubmitting(true);
    try {
      const res = await authService.resendVerification(email.trim());
      setResult({ tone: 'success', text: res.message });
    } catch (e) {
      setResult({ tone: 'error', text: toApiError(e).message });
    } finally {
      setSubmitting(false);
    }
  }

  const copy = {
    expired: { title: 'This link has expired', sub: 'Verification links last 24 hours. Enter your email and we’ll send a fresh one.' },
    invalid: { title: 'We couldn’t verify that link', sub: 'It may be incomplete or already replaced by a newer one. Request a new link below.' },
  }[reason as 'expired' | 'invalid'] ?? { title: 'Verify your email', sub: 'Enter your email address and we’ll send you a new verification link.' };

  return (
    <AuthForm
      eyebrow="Email verification"
      title={copy.title}
      subtitle={copy.sub}
      onSubmit={onSubmit}
      footer={<Link to="/login" className="font-medium text-cocoa">Back to sign in</Link>}
    >
      {result && <Alert tone={result.tone}>{result.text}</Alert>}
      <TextField label="Email address" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
      <Button type="submit" fullWidth loading={submitting} loadingText="Sending…">
        Send verification link
      </Button>
    </AuthForm>
  );
}
