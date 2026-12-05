import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

type Tone = 'error' | 'success' | 'info' | 'warning';

const TONES: Record<Tone, string> = {
  error: 'border-danger/25 bg-danger/[0.06] text-danger',
  success: 'border-success/25 bg-success/[0.07] text-success',
  info: 'border-gold/30 bg-gold/[0.08] text-cocoa',
  warning: 'border-rose/40 bg-rose/10 text-rose-dark',
};

const ICONS: Record<Tone, ReactNode> = {
  error: <path d="M12 8v5m0 3h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />,
  warning: <path d="M12 8v5m0 3h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  info: <path d="M12 16v-4m0-4h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  success: <path d="m8 12 3 3 5-6M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
};

export function Alert({ tone = 'info', title, children }: { tone?: Tone; title?: string; children?: ReactNode }) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        role={tone === 'error' ? 'alert' : 'status'}
        className={`flex gap-3 rounded-xl border px-4 py-3 text-sm ${TONES[tone]}`}
      >
        <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          {ICONS[tone]}
        </svg>
        <div className="space-y-0.5">
          {title && <p className="font-medium">{title}</p>}
          {children && <div className={title ? 'opacity-90' : ''}>{children}</div>}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
