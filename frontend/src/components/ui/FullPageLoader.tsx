import { Logo } from './Logo';
import { Spinner } from './Spinner';

export function FullPageLoader({ label = 'Preparing your workspace…' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-ivory" role="status" aria-live="polite">
      <Logo size="lg" />
      <div className="flex items-center gap-2 text-sm text-muted">
        <Spinner className="h-4 w-4 text-gold" />
        <span>{label}</span>
      </div>
    </div>
  );
}
