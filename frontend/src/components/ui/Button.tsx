import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
  icon?: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover shadow-soft',
  gold: 'bg-gold text-white hover:bg-gold-dark shadow-soft',
  secondary: 'bg-surface text-cocoa border border-beige hover:border-gold hover:bg-ivory',
  ghost: 'text-cocoa hover:bg-beige/50',
};

/** Shared classes so links can look like buttons without nesting <button> in <a>. */
export const buttonClasses = (variant: Variant = 'primary', fullWidth = false, extra = '') =>
  `inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-medium tracking-wide transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${fullWidth ? 'w-full' : ''} ${extra}`;

export function Button({
  variant = 'primary',
  loading = false,
  loadingText,
  fullWidth,
  icon,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses(variant, fullWidth, className)}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}
