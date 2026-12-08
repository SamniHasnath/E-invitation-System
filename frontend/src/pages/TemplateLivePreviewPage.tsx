import { Link, useParams } from 'react-router-dom';
import { customerApi } from '../services/api/domain';
import { useFetch } from '../utils/useFetch';
import { useAuth } from '../auth/hooks/useAuth';
import { buttonClasses } from '../components/ui/Button';
import { MoreIcons } from '../components/ui/Icons';
import { DevicePreview } from '../site/DevicePreview';
import { customizePath } from '../customer/pages/CustomerTemplatesPage';
import { priceLabel } from '../utils/format';

/**
 * Free, public live preview of a template as a real website (sample content).
 * "Customize design" creates the visitor's own copy and opens the editor
 * (sign-in first if needed). No request or approval step.
 */
export function TemplateLivePreviewPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const { data, error, loading } = useFetch(() => customerApi.template(id), [id]);
  const backTo = user?.role === 'CUSTOMER' ? '/customer/templates' : '/templates';
  const canCustomize = user?.role !== 'ADMIN';

  const customize = canCustomize ? (
    <Link to={customizePath(id)} className={buttonClasses('primary', false, 'h-10 px-5 uppercase tracking-[0.15em] text-xs')}>
      <MoreIcons.Edit className="h-4 w-4" /> Customize design
    </Link>
  ) : null;

  return (
    <div className="min-h-dvh bg-ivory">
      <header className="sticky top-0 z-20 border-b border-beige/80 bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link to={backTo} className="inline-flex items-center gap-1 text-sm text-muted hover:text-cocoa"><MoreIcons.Back className="h-4 w-4" /> All templates</Link>
            {data && (
              <div className="min-w-0 border-l border-beige pl-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold-dark">Live preview · {data.category?.name}</p>
                <h1 className="truncate font-heading text-lg font-semibold text-cocoa">{data.name}</h1>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            {data && (
              <div className="text-right">
                <p className="font-heading text-lg font-semibold text-brand">{priceLabel(data.price, data.currency)}</p>
                <p className="text-[11px] text-muted">{data.price > 0 ? 'one-time · pay when you publish' : 'free to publish'}</p>
              </div>
            )}
            {customize}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {error ? (
          <div className="py-24 text-center">
            <p className="font-heading text-2xl text-cocoa">This template isn’t available</p>
            <p className="mt-2 text-sm text-muted">{error.message}</p>
            <Link to={backTo} className={buttonClasses('secondary', false, 'mt-6')}>Browse templates</Link>
          </div>
        ) : loading || !data ? (
          <div className="h-[75vh] animate-pulse rounded-2xl bg-beige/40" />
        ) : (
          <div className="space-y-5">
            <DevicePreview payload={data.preview} height="calc(100dvh - 190px)" />
            <div className="grid gap-4 text-sm sm:grid-cols-[1fr_1fr_auto] sm:items-center">
              <div className="rounded-2xl bg-surface p-4">
                <p className="font-medium text-cocoa">You can personalise</p>
                <p className="mt-1 text-muted">{(Array.isArray(data.editableFields) ? data.editableFields : []).map((f) => f.label).join(' · ') || 'Text and photos'}</p>
              </div>
              <div className="rounded-2xl bg-surface p-4">
                <p className="font-medium text-cocoa">Design options</p>
                <p className="mt-1 text-muted">
                  {[data.customization.colors && 'Colours', data.customization.fonts && 'Fonts', data.customization.sections && 'Show / hide optional sections'].filter(Boolean).join(' · ') || 'Layout and design are fixed'}
                </p>
              </div>
              {customize}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
