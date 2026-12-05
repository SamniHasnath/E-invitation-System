import type { ComponentType, ReactNode, SVGProps } from 'react';
import { motion } from 'framer-motion';
import { Icon } from '../ui/Icons';
import { CountUp, EASE_OUT } from '../ui/Motion';

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_OUT }}
      className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
    >
      <div>
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-dark">{eyebrow}</p>}
        <h1 className="mt-2 font-heading text-3xl font-medium text-cocoa sm:text-[34px] sm:leading-tight">{title}</h1>
        <span className="mt-3 flex items-center gap-2 text-gold" aria-hidden="true">
          <span className="h-px w-10 bg-gold/70" />
          <svg viewBox="0 0 12 12" className="h-2 w-2"><path d="M6 0 12 6 6 12 0 6Z" fill="currentColor" /></svg>
          <span className="h-px w-10 bg-gradient-to-r from-gold/70 to-transparent" />
        </span>
        {description && <p className="mt-2 max-w-xl text-[15px] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-3">{actions}</div>}
    </motion.div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: StatIcon,
  index = 0,
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  index?: number;
  loading?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.07, duration: 0.5, ease: EASE_OUT }}
      whileHover={{ y: -4 }}
      className="group relative overflow-hidden rounded-2xl border border-beige/80 bg-surface p-5 shadow-soft transition-shadow duration-300 hover:shadow-lift"
    >
      {/* gold aura that blooms on hover */}
      <span className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gold/15 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 bg-ivory text-brand transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
          <StatIcon className="h-4 w-4" />
        </span>
      </div>
      {loading ? (
        <div className="mt-3 h-9 w-16 animate-pulse rounded-lg bg-beige/50" aria-label="Loading" />
      ) : (
        <p className="mt-3 font-heading text-[30px] font-medium leading-none text-brand"><CountUp value={value} /></p>
      )}
      {hint && <p className="mt-3 text-xs text-muted">{hint}</p>}
    </motion.div>
  );
}

export function Panel({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, ease: EASE_OUT }}
      className={`rounded-2xl border border-beige/80 bg-surface shadow-soft ${className}`}
    >
      <div className="flex items-center justify-between border-b border-beige/60 px-6 py-4">
        <h2 className="font-heading text-xl font-medium text-cocoa">{title}</h2>
        {action}
      </div>
      <div className="p-6">{children}</div>
    </motion.section>
  );
}

export function ComingSoon({ title, description, bullets }: { title: string; description: string; bullets: string[] }) {
  return (
    <>
      <PageHeader eyebrow="Coming soon" title={title} description={description} />
      <div className="relative overflow-hidden rounded-3xl border border-dashed border-beige-dark bg-surface/70 p-8 sm:p-12">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-gold/20" />
        <div className="relative max-w-lg">
          <span className="inline-flex items-center gap-2 rounded-full bg-beige/60 px-3 py-1 text-xs font-medium text-cocoa">
            <Icon.Sparkle className="h-3.5 w-3.5 text-gold-dark" /> In the next release
          </span>
          <ul className="mt-6 space-y-3">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm text-cocoa-light">
                <Icon.Check className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {b}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-xs text-muted">This area is already protected by authentication and role checks on both the app and the API.</p>
        </div>
      </div>
    </>
  );
}

export function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-danger/20 bg-danger/[0.04] p-5 text-sm text-danger sm:flex-row sm:items-center sm:justify-between">
      <span>{message}</span>
      <button onClick={onRetry} className="rounded-full border border-danger/30 px-4 py-1.5 text-xs font-medium hover:bg-danger/10">
        Try again
      </button>
    </div>
  );
}
