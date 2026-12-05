import { Link } from 'react-router-dom';
import { useAuth } from '../auth/hooks/useAuth';
import { homeFor } from '../utils/roles';
import { buttonClasses } from '../components/ui/Button';
import { MoreIcons } from '../components/ui/Icons';
import { TemplateGallery } from '../customer/pages/CustomerTemplatesPage';

/** Public template gallery: anyone can browse and open free live previews. */
export function PublicTemplatesPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-dvh bg-ivory text-cocoa">
      <header className="border-b border-beige/80 bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> Home</Link>
          {user ? <Link to={homeFor(user.role)} className={buttonClasses('primary', false, 'h-10')}>My dashboard</Link>
            : <Link to="/register" className={buttonClasses('primary', false, 'h-10')}>Create free account</Link>}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-gold-dark">Templates</p>
        <h1 className="mt-2 font-heading text-4xl font-medium text-cocoa">Preview every invitation website <em className="text-brand">for free</em></h1>
        <p className="mb-8 mt-2 max-w-2xl text-muted">Open any template as a real website on desktop, tablet or mobile. When you find the one you love, click Customize and make it yours. Editing is free; you pay once when you publish.</p>
        <TemplateGallery />
      </main>
    </div>
  );
}
