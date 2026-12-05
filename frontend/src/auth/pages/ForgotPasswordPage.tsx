import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthForm } from '../components/AuthForm';
import { authService } from '../services/authService';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { toApiError } from '../../services/api/errors';
import { validateEmail } from '../../utils/validation';

const BackToLogin = () => (
  <Link to="/login" className="inline-flex items-center gap-1.5 font-medium text-brand hover:text-gold-dark">
    <span aria-hidden="true">←</span> Back to sign in
  </Link>
);

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    if (err) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await authService.forgotPassword(email.trim());
      // Same success message whether or not the account exists (no enumeration).
      setSentTo(email.trim());
    } catch (e) {
      setFormError(toApiError(e).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <AuthForm eyebrow="Check your email" title="Reset link on its way" titleSuffix="📩" footer={<BackToLogin />}>
        <Alert tone="success">
          If an account exists for <span className="font-medium">{sentTo}</span>, you’ll receive a link to reset your password shortly. The link expires in 30 minutes.
        </Alert>
        <Button variant="secondary" fullWidth onClick={() => setSentTo(null)}>
          Use a different email
        </Button>
      </AuthForm>
    );
  }

  return (
    <AuthForm
      title="Forgot your password?"
      titleSuffix="🔑"
      subtitle="Enter the email you signed up with and we’ll send you a secure link to choose a new one."
      onSubmit={onSubmit}
      footer={<BackToLogin />}
    >
      {formError && <Alert tone="error">{formError}</Alert>}
      <TextField
        label="Email address"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (error) setError(undefined);
        }}
        error={error}
        autoFocus
      />
      <Button type="submit" fullWidth loading={submitting} loadingText="Sending link…">
        Send reset link
      </Button>
    </AuthForm>
  );
}
