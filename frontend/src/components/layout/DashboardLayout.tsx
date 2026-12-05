import { useEffect, useRef, useState, type ComponentType, type SVGProps } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Logo } from '../ui/Logo';
import { Icon } from '../ui/Icons';
import { useAuth } from '../../auth/hooks/useAuth';
import { initials } from '../../utils/format';
import { ThemeToggle } from '../ui/ThemeToggle';

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

interface DashboardLayoutProps {
  nav: NavItem[];
  areaLabel: string; // e.g. "Admin console" / "My studio"
}

function SidebarContent({ nav, areaLabel, onNavigate }: DashboardLayoutProps & { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-7 pb-6">
        <Logo size="sm" tone="light" />
        <p className="mt-3 pl-11 text-[11px] font-medium uppercase tracking-[0.25em] text-[#e6c98f]">{areaLabel}</p>
        <span className="mt-4 block h-px bg-gradient-to-r from-transparent via-[#e6c98f]/50 to-transparent" aria-hidden="true" />
      </div>
      <motion.nav
        className="flex-1 space-y-0.5 overflow-y-auto px-3"
        aria-label="Main"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035, delayChildren: 0.1 } } }}
      >
        {nav.map(({ to, label, icon: ItemIcon }) => (
          <motion.div key={to} variants={{ hidden: { opacity: 0, x: -10 }, show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } } }}>
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                isActive ? 'bg-white/12 font-medium text-on-brand' : 'text-on-brand/75 hover:bg-white/6 hover:text-on-brand'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="nav-indicator" className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#e6c98f]" />}
                <ItemIcon className={`h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-[#e6c98f]' : 'text-on-brand/60 group-hover:text-on-brand'}`} />
                <span className="transition-transform duration-200 group-hover:translate-x-0.5">{label}</span>
              </>
            )}
          </NavLink>
          </motion.div>
        ))}
      </motion.nav>
      <div className="border-t border-white/15 p-3">
        <ProfileMenu onNavigate={onNavigate} />
      </div>
    </div>
  );
}

/** Signed-in user card at the bottom of the side navigation; its menu opens upward. */
function ProfileMenu({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, []);

  if (!user) return null;

  async function signOut() {
    setSigningOut(true);
    await logout();
    navigate('/login', { replace: true, state: { notice: 'You have been signed out.' } });
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-white/10 ${open ? 'bg-white/10' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e6c98f]/60 bg-white/10 font-heading text-sm italic text-on-brand">{initials(user.name)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium leading-tight text-on-brand">{user.name}</span>
          <span className="block text-[11px] uppercase tracking-wider text-on-brand/60">{user.role === 'ADMIN' ? 'Administrator' : 'Customer'}</span>
        </span>
        <Icon.Chevron className={`h-4 w-4 shrink-0 text-on-brand/60 transition-transform duration-200 ${open ? '-rotate-90' : 'rotate-90'}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 bottom-full z-30 mb-2 origin-bottom overflow-hidden rounded-2xl border border-beige bg-surface shadow-lift"
          >
            <div className="border-b border-beige/70 px-4 py-3">
              <p className="truncate text-sm font-medium text-cocoa">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            {[
              { to: user.role === 'ADMIN' ? '/admin/profile' : '/customer/profile', label: 'Profile' },
              { to: user.role === 'ADMIN' ? '/admin/account' : '/customer/settings', label: 'Account settings' },
            ].map((l) => (
              <Link key={l.to} role="menuitem" to={l.to} onClick={() => { setOpen(false); onNavigate?.(); }} className="block px-4 py-2.5 text-sm text-cocoa-light hover:bg-ivory hover:text-cocoa">{l.label}</Link>
            ))}
            <button
              role="menuitem"
              onClick={signOut}
              disabled={signingOut}
              className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-cocoa-light transition-colors hover:bg-ivory hover:text-cocoa disabled:opacity-60"
            >
              <Icon.Logout className="h-4 w-4" /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Shared shell for admin and customer areas: sidebar, top bar, mobile drawer. */
export function DashboardLayout({ nav, areaLabel }: DashboardLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const current = nav.find((n) => location.pathname.startsWith(n.to));

  return (
    <div className="min-h-dvh bg-ivory">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-brand bg-[radial-gradient(circle_at_20%_0%,rgb(230_201_143/0.18),transparent_45%)] shadow-lift lg:block">
        <SidebarContent nav={nav} areaLabel={areaLabel} />
      </aside>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 bg-brand shadow-lift lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Navigation"
            >
              <button onClick={() => setDrawerOpen(false)} className="absolute right-4 top-6 rounded-lg p-1.5 text-on-brand/70 hover:text-on-brand" aria-label="Close menu">
                <Icon.Close />
              </button>
              <SidebarContent nav={nav} areaLabel={areaLabel} onNavigate={() => setDrawerOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between gap-4 border-b border-beige/70 bg-ivory/85 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button onClick={() => setDrawerOpen(true)} className="rounded-lg p-2 text-cocoa hover:bg-beige/40 lg:hidden" aria-label="Open menu">
              <Icon.Menu />
            </button>
            <p className="text-sm text-muted">
              <span className="hidden sm:inline">{areaLabel} / </span>
              <span className="font-heading text-base italic text-cocoa">{current?.label ?? 'Overview'}</span>
            </p>
          </div>
          <ThemeToggle />
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
          {/* each page fades and rises in when you navigate */}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
