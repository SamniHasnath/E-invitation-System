import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../auth/hooks/useAuth';
import { Logo } from '../components/ui/Logo';
import { Icon } from '../components/ui/Icons';
import { buttonClasses } from '../components/ui/Button';
import { homeFor } from '../utils/roles';

export function UnauthorizedPage() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-6 text-center">
      <Logo />
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-12 max-w-md">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-beige/60 text-gold-dark"><Icon.Shield className="h-6 w-6" /></span>
        <p className="mt-6 text-xs font-medium uppercase tracking-[0.2em] text-gold">403 · Access restricted</p>
        <h1 className="mt-2 font-heading font-semibold text-2xl text-cocoa">This page isn’t part of your account</h1>
        <p className="mt-3 text-[15px] text-muted">
          You’re signed in, but this area is reserved for a different type of account. If you think this is a mistake, contact your administrator.
        </p>
        <Link to={homeFor(user?.role)} className={buttonClasses('primary', false, 'mt-8')}>
          Back to my dashboard
        </Link>
      </motion.div>
    </div>
  );
}
