import type { FormEvent, ReactNode } from 'react';
import { motion } from 'framer-motion';

interface AuthFormProps {
  title: string;
  /** Decorative extra after the title (e.g. an emoji); hidden from screen readers. */
  titleSuffix?: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: string;
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** Consistent heading + animated form shell shared by all auth pages. */
export function AuthForm({ title, titleSuffix, subtitle, eyebrow, onSubmit, children, footer }: AuthFormProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      {eyebrow && <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-gold">{eyebrow}</p>}
      <h1 className="font-heading font-semibold text-[26px] leading-tight text-cocoa sm:text-[30px]">
        {title}
        {titleSuffix && <span aria-hidden="true" className="ml-2 inline-block origin-[70%_70%] motion-safe:animate-[wave_2.4s_ease-in-out_1]">{titleSuffix}</span>}
      </h1>
      {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
      <div className="mt-8">
        {onSubmit ? (
          <form noValidate onSubmit={onSubmit} className="space-y-5">
            {children}
          </form>
        ) : (
          <div className="space-y-5">{children}</div>
        )}
      </div>
      {footer && <div className="mt-8 text-center text-sm text-muted">{footer}</div>}
    </motion.div>
  );
}
