import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { customerApi } from '../../services/api/domain';
import { useFetch } from '../../utils/useFetch';
import { ErrorPanel, PageHeader } from '../../components/layout/DashboardParts';
import { buttonClasses } from '../../components/ui/Button';
import { EmptyState, SearchInput } from '../../components/ui/ListControls';
import { Icon, MoreIcons } from '../../components/ui/Icons';
import { TemplateThumb } from '../../components/templates/TemplateThumb';
import { TiltCard, staggerContainer, staggerItem } from '../../components/ui/Motion';
import { priceLabel } from '../../utils/format';

/** Links shared by the gallery, the live preview page and the home page. */
export const livePreviewPath = (templateId: string) => `/templates/${templateId}/preview`;
export const customizePath = (templateId: string) => `/customer/start/${templateId}`;

/** Browse the five categories, live-preview any template for free, then customise it. */
export function CustomerTemplatesPage() {
  return (
    <>
      <PageHeader eyebrow="Browse templates" title="Invitation website templates"
        description="Every template is a complete website — opening animation, countdown, story, gallery, map and RSVP. Preview and customise for free. You only pay once, when you publish your website." />
      <TemplateGallery />
    </>
  );
}

/** Category tabs + search + template cards. Used in the customer portal and on the public /templates page. */
export function TemplateGallery() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const [q, setQ] = useState('');
  const cats = useFetch(() => customerApi.categories());
  const { data, error, loading, reload } = useFetch(() => customerApi.templates({ category: category || undefined, q: q || undefined }), [category, q]);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Categories">
          {[{ slug: '', name: 'All', publishedTemplates: undefined }, ...(cats.data ?? [])].map((c) => {
            const active = category === c.slug;
            return (
              <button key={c.slug || 'all'} role="tab" aria-selected={active} onClick={() => setParams(c.slug ? { category: c.slug } : {})}
                className={`relative shrink-0 rounded-full border px-4 py-2 text-sm transition-colors duration-300 ${active ? 'border-brand text-on-brand' : 'border-beige bg-surface text-cocoa-light hover:border-gold'}`}>
                {/* the maroon pill glides between categories */}
                {active && <motion.span layoutId="category-pill" className="absolute inset-0 rounded-full bg-brand" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative">{c.name}{c.publishedTemplates !== undefined && <span className="ml-1.5 opacity-70">{c.publishedTemplates}</span>}</span>
              </button>
            );
          })}
        </div>
        <SearchInput value={q} onChange={setQ} placeholder="Search styles — floral, luxury, kids…" label="Search templates" />
      </div>

      {error && <ErrorPanel message={error.message} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-80 animate-pulse rounded-3xl bg-beige/40" />)}</div>
      ) : !data?.length ? (
        <EmptyState icon={<Icon.Template />} title="No templates found">Try another category or search term.</EmptyState>
      ) : (
        <motion.div key={`${category}|${q}`} className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" variants={staggerContainer} initial="hidden" animate="show">
          {data.map((t) => (
            <TiltCard key={t.id} variants={staggerItem} className="group flex flex-col overflow-hidden rounded-3xl border border-beige/80 bg-surface shadow-soft transition-shadow duration-300 hover:shadow-lift">
              <Link to={livePreviewPath(t.id)} className="shimmer-on-hover relative block overflow-hidden" aria-label={`Live preview of ${t.name}`}>
                <div className="transition-transform duration-700 ease-out group-hover:scale-[1.06]"><TemplateThumb theme={t.theme} name={t.name} category={t.category?.slug} thumbnailUrl={t.thumbnailUrl} /></div>
                <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/25 group-hover:opacity-100">
                  <span className="translate-y-3 rounded-full bg-white/95 px-4 py-2 text-sm font-medium text-cocoa shadow-lg transition-transform duration-300 group-hover:translate-y-0">Live preview</span>
                </span>
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-gold-dark">{t.category?.name} · {t.style}</p>
                <div className="mt-1 flex items-baseline justify-between gap-3">
                  <h2 className="font-heading font-semibold text-xl text-cocoa">{t.name}</h2>
                  <span className="shrink-0 font-heading text-lg font-semibold text-brand">{priceLabel(t.price, t.currency)}</span>
                </div>
                {t.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{t.description}</p>}
                <p className="mt-2 text-xs text-muted">{t.sectionCount} sections · free preview &amp; editing{t.price > 0 && ' · pay when you publish'}</p>
                <div className="mt-auto flex gap-2 pt-4">
                  <Link to={livePreviewPath(t.id)} className={buttonClasses('secondary', false, 'h-10 flex-1 px-4')}><MoreIcons.Eye className="h-4 w-4" /> Live preview</Link>
                  <Link to={customizePath(t.id)} className={buttonClasses('primary', false, 'h-10 flex-1 px-4')}><MoreIcons.Edit className="h-4 w-4" /> Customize</Link>
                </div>
              </div>
            </TiltCard>
          ))}
        </motion.div>
      )}
    </>
  );
}
