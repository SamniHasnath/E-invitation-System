import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { AuthShowcase, AuthShowcaseBanner } from './AuthShowcase';

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Shared layout for every auth page (login, register, password reset, verify email).
 * Desktop: a large rounded image panel on the left, form on the right.
 * Phones/tablets: the image becomes a short banner above the form.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-ivory lg:gap-4 lg:p-4">
      <main className="relative flex flex-1 flex-col lg:order-2 lg:max-w-[50%] xl:max-w-[46%]">
        <header className="flex items-center justify-between px-6 py-6 sm:px-10">
          <Link to="/">
            <Logo size="sm" />
          </Link>
          <ThemeToggle />
        </header>

        <div className="px-6 sm:px-10 lg:hidden">
          <AuthShowcaseBanner />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
          <motion.div
            className="w-full max-w-[420px]"
            initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.7, ease: EASE, delay: 0.1 }}
          >
            {children}
          </motion.div>
        </div>

        <footer className="px-6 pb-6 text-center text-[11px] uppercase tracking-[0.18em] text-muted sm:px-10">
          © {new Date().getFullYear()} InviteAura · All rights reserved
        </footer>
      </main>

      <aside className="sticky top-4 hidden h-[calc(100dvh-2rem)] flex-1 lg:order-1 lg:block">
        <motion.div
          className="h-full"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <AuthShowcase />
        </motion.div>
      </aside>
    </div>
  );
}
