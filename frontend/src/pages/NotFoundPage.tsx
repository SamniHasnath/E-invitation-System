import { Link } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import { buttonClasses } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-ivory px-6 text-center">
      <Logo />
      <p className="mt-12 font-heading font-semibold text-7xl italic text-beige-dark">404</p>
      <h1 className="mt-4 font-heading font-semibold text-2xl text-cocoa">This page has slipped away</h1>
      <p className="mt-3 text-[15px] text-muted">The page you’re looking for doesn’t exist or has moved.</p>
      <Link to="/" className={buttonClasses('primary', false, 'mt-8')}>Return home</Link>
    </div>
  );
}
