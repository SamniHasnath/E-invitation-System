import { useEffect, useState, type FormEvent } from 'react';
import { publicApi } from '../../services/api/domain';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AuthForm } from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { TextField } from '../../components/ui/TextField';
import { PasswordField } from '../../components/ui/PasswordField';
import { PasswordStrength } from '../../components/ui/PasswordStrength';
import { Checkbox } from '../../components/ui/Checkbox';
import { Button, buttonClasses } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { toApiError } from '../../services/api/errors';
import { validateConfirm, validateEmail, validateNewPassword } from '../../utils/validation';

type Field = 'name' | 'email' | 'password' | 'confirmPassword' | 'acceptTerms';
type Errors = Partial<Record<Field, string>>;

export function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', acceptTerms: false });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ email: string; requiresVerification: boolean } | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    publicApi.settings().then((s) => setClosed(!s.allowRegistration)).catch(() => {});
  }, []);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as Field]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): Errors => ({
    name: form.name.trim().length < 2 ? 'Please enter your full name' : undefined,
    email: validateEmail(form.email),
    password: validateNewPassword(form.password),
    confirmPassword: validateConfirm(form.password, form.confirmPassword),
    acceptTerms: form.acceptTerms ? undefined : 'Please accept the terms and conditions',
  });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    setSubmitting(true);
    setFormError(null);
    try {
      // Note: no role is sent — the server always creates a CUSTOMER.
      const res = await register({ ...form, name: form.name.trim(), email: form.email.trim() });
      setDone({ email: res.user.email, requiresVerification: res.requiresEmailVerification });
    } catch (err) {
      const apiErr = toApiError(err);
      if (apiErr.code === 'REGISTRATION_CLOSED') {
        setClosed(true);
      } else if (apiErr.code === 'EMAIL_TAKEN') {
        setErrors({ email: 'An account with this email already exists.' });
      } else if (apiErr.code === 'VALIDATION_FAILED' && Object.keys(apiErr.fieldErrors).length) {
        setErrors(apiErr.fieldErrors as Errors);
      } else {
        setFormError(apiErr.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (closed) {
    return (
      <AuthForm
        eyebrow="Registrations paused"
        title="We’ll be back soon"
        subtitle="New sign-ups are paused for a little while. If you already have an account, you can still sign in."
      >
        <Link to="/login" className={buttonClasses('primary', true)}>Go to sign in</Link>
      </AuthForm>
    );
  }

  if (done) {
    return (
      <AuthForm
        eyebrow="Almost there"
        title={done.requiresVerification ? 'Check your inbox' : 'You’re all set'}
        subtitle={
          done.requiresVerification ? (
            <>
              We’ve sent a verification link to <span className="font-medium text-cocoa">{done.email}</span>. Open it to activate your account.
            </>
          ) : (
            'Your account is ready. Sign in to start planning.'
          )
        }
        footer={
          done.requiresVerification && (
            <>
              Didn’t get it?{' '}
              <Link to={`/verify-email?email=${encodeURIComponent(done.email)}`} className="font-medium text-cocoa underline decoration-gold/60 underline-offset-4">
                Resend the email
              </Link>
            </>
          )
        }
      >
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex justify-center py-2">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-beige/60 text-gold">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </span>
        </motion.div>
        <Link to="/login" className={buttonClasses(done.requiresVerification ? 'secondary' : 'primary', true)}>
          Go to sign in
        </Link>
      </AuthForm>
    );
  }

  return (
    <AuthForm
      title="Create your account"
      titleSuffix="✨"
      subtitle="Start crafting invitation websites for weddings, birthdays, engagements, anniversaries and corporate events."
      onSubmit={onSubmit}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand underline decoration-gold/60 underline-offset-4 hover:decoration-gold">
            Sign in
          </Link>
        </>
      }
    >
      {formError && <Alert tone="error">{formError}</Alert>}

      <TextField label="Full name" name="name" autoComplete="name" placeholder="Amara Perera" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus />
      <TextField label="Email address" type="email" name="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
      <div>
        <PasswordField label="Password" name="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={(e) => set('password', e.target.value)} error={errors.password} />
        {form.password && <PasswordStrength password={form.password} />}
      </div>
      <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" placeholder="Re-enter your password" value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} error={errors.confirmPassword} />
      <Checkbox
        name="acceptTerms"
        checked={form.acceptTerms}
        onChange={(e) => set('acceptTerms', e.target.checked)}
        error={errors.acceptTerms}
        label={
          <>
            I agree to the{' '}
            <a href="#terms" className="text-cocoa underline decoration-gold/60 underline-offset-2">Terms of Service</a> and{' '}
            <a href="#privacy" className="text-cocoa underline decoration-gold/60 underline-offset-2">Privacy Policy</a>.
          </>
        }
      />
      <Button type="submit" fullWidth loading={submitting} loadingText="Creating your account…">
        Create account
      </Button>
    </AuthForm>
  );
}
