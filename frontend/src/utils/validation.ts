/**
 * Client-side validation for fast feedback. The API re-validates everything;
 * these rules mirror backend/src/common/utils/password-policy.ts.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const validateEmail = (email: string): string | undefined => {
  if (!email.trim()) return 'Email is required';
  if (!EMAIL_RE.test(email.trim())) return 'Enter a valid email address';
  return undefined;
};

export const passwordRules = [
  { id: 'length', label: 'At least 8 characters', test: (p: string) => p.length >= 8 && p.length <= 128 },
  { id: 'upper', label: 'One uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number', test: (p: string) => /\d/.test(p) },
] as const;

export const validateNewPassword = (password: string): string | undefined => {
  if (!password) return 'Password is required';
  if (!passwordRules.every((r) => r.test(password))) {
    return 'Use 8+ characters with an uppercase letter, a lowercase letter and a number';
  }
  return undefined;
};

export const validateConfirm = (password: string, confirm: string): string | undefined => {
  if (!confirm) return 'Please confirm your password';
  if (password !== confirm) return 'Passwords do not match';
  return undefined;
};

/** 0–4 strength score used by the strength meter (purely advisory). */
export function passwordStrength(password: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!password) return { score: 0, label: '' };
  let score = passwordRules.filter((r) => r.test(password)).length;
  if (password.length >= 12 && /[^A-Za-z0-9]/.test(password)) score += 1;
  const clamped = Math.min(4, Math.max(1, score - 1)) as 1 | 2 | 3 | 4;
  return { score: clamped, label: ['', 'Weak', 'Fair', 'Good', 'Strong'][clamped] };
}
