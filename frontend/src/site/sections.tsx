import { AddPhotoButton, EmptyPhotoFrame, useCanAdd } from './SiteEdit';
import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { assetUrl } from '../services/api/domain';
import type { ListItem, SiteSection } from './types';
import { Reveal, Tilt, useSite } from './SiteContext';
import { HeroDecor, Ornament, Particles } from './Decorations';
import { CorporateStage } from './CorporateStage';
import { AuraSpotlight, LetterReveal, useCalm, useHeroParallax } from './Effects';
import { alpha, icsFor, interpolate, longDate, mapsEmbedUrl, mapsSearchUrl, monogram, str, timeOf } from './theme';

export interface SectionProps {
  section: SiteSection;
  index: number;
}

const list = (v: unknown): ListItem[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const images = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Section wrapper: background, spacing, anchor id and heading. */
export function Shell({ section, index, children, heading = true, fallbackTitle, className = '' }: SectionProps & { children: ReactNode; heading?: boolean; fallbackTitle?: string; className?: string }) {
  const { theme, values } = useSite();
  const style = section.style ?? {};
  const bg = (style.background as string) || (index % 2 ? 'alt' : 'base');
  const pad = { sm: 'py-14', md: 'py-20 @2xl:py-24', lg: 'py-24 @2xl:py-32' }[(style.padding as string) || 'md'];
  const title = interpolate(section.title, values) || fallbackTitle || '';
  const subtitle = interpolate(section.subtitle, values);
  const img = bg === 'image' && typeof style.backgroundImage === 'string' ? assetUrl(style.backgroundImage) : undefined;
  return (
    <section
      id={`s-${section.id}`}
      data-section={section.type}
      className={`relative scroll-mt-16 overflow-hidden px-5 @2xl:px-10 ${pad} ${bg === 'image' ? 's-bg-dark' : `s-bg-${bg}`} ${className}`}
      style={img ? { backgroundImage: `linear-gradient(rgb(0 0 0 / 0.55), rgb(0 0 0 / 0.55)), url(${img})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
    >
      <div className={`relative mx-auto max-w-5xl ${style.align === 'left' ? 'text-left' : 'text-center'}`}>
        {heading && title && (
          <Reveal kind={(style.animation as string) || 'rise'} className="mb-10 @2xl:mb-14">
            {subtitle && <p className="s-eyebrow mb-3">{subtitle}</p>}
            <h2 className="s-heading text-[calc(2rem*var(--s-heading-scale))] @2xl:text-[calc(2.8rem*var(--s-heading-scale))]">{title}</h2>
            <Ornament theme={theme} />
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
}

// ======================================================================= HERO

function Names({ text }: { text: string }) {
  const calm = useCalm();
  const { ready } = useSite();
  const parts = text.split(/\s+&\s+/);
  if (parts.length !== 2) return <LetterReveal text={text} delay={0.15} />;
  return (
    <>
      <LetterReveal text={parts[0]} delay={0.15} className="block" />
      <motion.span
        className="my-1 block text-[0.55em] italic"
        style={{ color: 'var(--s-accent)' }}
        initial={calm ? false : { opacity: 0, scale: 0.4, rotate: -20 }}
        animate={ready === false ? undefined : { opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 160, damping: 12, delay: 0.25 + parts[0].length * 0.04 }}
      >
        &amp;
      </motion.span>
      <LetterReveal text={parts[1]} delay={0.4 + parts[0].length * 0.04} className="block" />
    </>
  );
}

export function HeroSection({ section }: SectionProps) {
  const { theme, values, payload } = useSite();
  const title = interpolate(section.title, values) || str(values.hostNames) || str(values.title) || 'Our celebration';
  const subtitle = interpolate(section.subtitle, values);
  const cover = assetUrl(str(values.coverImage) || null);
  const logo = section.config?.showLogo ? assetUrl(str(values.companyLogo) || null) : undefined;
  const date = str(values.eventDate);
  const guest = payload.guest?.name;
  const layout = theme.heroLayout;
  const rsvpId = payload.sections.find((s) => s.type === 'RSVP')?.id;
  const detailsId = payload.sections.find((s) => s.type === 'EVENT_DETAILS')?.id;
  const premiumCorporate = theme.preset === 'corporate-elegance';
  const decorTheme = theme.preset === 'noor-e-nikah' ? { ...theme, decoration: 'florals' as const } : theme;
  const categoryLabel = premiumCorporate ? str(section.config?.categoryLabel) : '';
  const calm = useCalm();
  const { ref: heroRef, bgY, fgY, fade } = useHeroParallax();

  const text = (inverse = false) => (
    <div className={inverse ? 'text-white' : ''}>
      {categoryLabel && <span className="ce-category-badge">{interpolate(categoryLabel, values)}</span>}
      {logo && <img src={logo} alt="" className="mx-auto mb-6 h-14 w-auto object-contain" />}
      {guest && <p className="mb-3 text-sm italic opacity-80">Dear {guest}, you are invited</p>}
      {theme.preset === 'noor-e-nikah' && <p className="mb-4 text-xs tracking-wide" style={{ color: inverse ? 'rgb(255 255 255 / .84)' : theme.primary }}>Sample artwork is AI-generated concept imagery. Replace it with your own photos before publishing.</p>}
      {subtitle && <p className="s-eyebrow mb-5" style={inverse ? { color: '#fff' } : undefined}>{subtitle}</p>}
      <h1 className={`s-heading text-[calc(2.9rem*var(--s-heading-scale))] @md:text-[calc(3.6rem*var(--s-heading-scale))] @3xl:text-[calc(5rem*var(--s-heading-scale))] ${theme.preset === 'luxury' || theme.preset === 'gala' ? 's-shimmer-text' : ''}`} style={inverse ? { color: '#fff' } : undefined}>
        <Names text={title} />
      </h1>
      {section.config?.showDate !== false && date && (
        <div className="mt-7 flex flex-col items-center gap-1" style={inverse ? { color: '#fff' } : undefined}>
          <p className="s-heading text-xl italic @md:text-2xl" style={inverse ? { color: '#fff' } : { color: 'var(--s-text)' }}>{longDate(date)}</p>
          {str(values.venue) && <p className="s-eyebrow" style={inverse ? { color: 'rgb(255 255 255 / 0.85)' } : undefined}>{timeOf(date)} · {str(values.venue)}</p>}
        </div>
      )}
      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        {rsvpId && payload.rsvp.open && <a href={`#s-${rsvpId}`} className="s-btn">{premiumCorporate ? 'Reserve your place' : 'RSVP'}</a>}
        {premiumCorporate && detailsId && <a href={`#s-${detailsId}`} className="ce-explore-link">Explore event <span aria-hidden="true">↓</span></a>}
      </div>
    </div>
  );

  const photo = (shape: 'arch' | 'circle' | 'rect') =>
    cover ? (
      <Tilt className="mx-auto w-full max-w-[340px]">
        <img src={cover} alt={theme.preset === 'noor-e-nikah' ? 'AI-generated wedding couple concept; replace with your own photo' : ''} className="h-full w-full object-cover" style={{ aspectRatio: shape === 'circle' ? '1' : '4 / 5', borderRadius: shape === 'arch' ? '999px 999px var(--s-radius) var(--s-radius)' : shape === 'circle' ? '50%' : 'var(--s-radius)', border: `6px solid ${theme.surface}`, boxShadow: `0 30px 60px -30px ${alpha(theme.primary, 0.6)}` }} />
      </Tilt>
    ) : null;

  if (layout === 'fullbleed') {
    return (
      <AuraSpotlight sectionRef={heroRef} id={`s-${section.id}`} className="relative flex min-h-[92vh] items-center justify-center overflow-hidden px-6 text-center">
        <motion.div className="absolute -inset-y-[15%] inset-x-0" style={{ y: bgY, ...(cover ? { backgroundImage: `url(${cover})`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: `radial-gradient(120% 90% at 20% 10%, ${alpha(theme.accent, 0.55)}, transparent 60%), radial-gradient(100% 80% at 90% 90%, ${alpha(theme.primary, 0.9)}, ${theme.primary})` }) }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(0 0 0 / 0.25), rgb(0 0 0 / 0.55))' }} />
        {premiumCorporate && <CorporateStage calm={calm} />}
        <div className="s-layer-back absolute inset-0"><Particles theme={theme} /><HeroDecor theme={decorTheme} /></div>
        <motion.div className="relative z-10" style={{ y: fgY, opacity: fade }}>
          <div className="s-layer-front"><Reveal kind="zoom" className="py-24">{text(true)}</Reveal></div>
        </motion.div>
      </AuraSpotlight>
    );
  }

  if (layout === 'split') {
    return (
      <AuraSpotlight sectionRef={heroRef} id={`s-${section.id}`} className="relative overflow-hidden s-bg-base">
        <motion.div className="absolute inset-0" style={{ y: bgY }}><div className="s-layer-back absolute inset-0"><HeroDecor theme={decorTheme} /></div></motion.div>
        <div className="relative mx-auto grid min-h-[88vh] max-w-6xl items-center gap-10 px-6 py-20 @3xl:grid-cols-2 @3xl:px-10">
          <Reveal kind="slide" className="text-center @3xl:text-left [&_.flex]:@3xl:items-start"><div className="s-layer-front">{text()}</div></Reveal>
          <Reveal kind="zoom">
            {cover ? photo('rect') : (
              <Tilt className="mx-auto w-full max-w-[380px]">
                <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden" style={{ borderRadius: 'var(--s-radius)', background: `linear-gradient(150deg, ${theme.primary}, ${alpha(theme.accent, 0.9)})` }}>
                  <Particles theme={theme} density={0.6} />
                  <span className="s-heading s-pop text-[7rem] leading-none" style={{ color: alpha(theme.background, 0.9) }}>{monogram(values)}</span>
                  <div className="absolute inset-x-0 bottom-6 flex justify-center"><AddPhotoButton field="coverImage" label="Add cover photo" /></div>
                </div>
              </Tilt>
            )}
          </Reveal>
        </div>
      </AuraSpotlight>
    );
  }

  if (layout === 'framed') {
    return (
      <AuraSpotlight sectionRef={heroRef} id={`s-${section.id}`} className="relative flex min-h-[92vh] items-center justify-center overflow-hidden px-5 py-16 s-bg-base">
        <div className="s-layer-back absolute inset-0"><Particles theme={theme} /></div>
        <Reveal kind="zoom" className="relative z-10 w-full max-w-2xl">
          <Tilt max={9}>
            <div className="relative px-8 py-16 text-center @md:px-14 @md:py-20" style={{ background: theme.surface, borderRadius: 'var(--s-radius)', boxShadow: `0 40px 80px -40px ${alpha(theme.primary, 0.6)}` }}>
              <HeroDecor theme={theme.preset === 'noor-e-nikah' ? decorTheme : { ...theme, decoration: 'gold-frame' }} />
              {cover && <img src={cover} alt="" className="s-pop mx-auto mb-8 h-36 w-36 rounded-full object-cover" style={{ border: `3px solid ${theme.accent}` }} />}
              <div className="s-pop-sm">{text()}</div>
            </div>
          </Tilt>
        </Reveal>
      </AuraSpotlight>
    );
  }

  // centered + arch
  return (
    <AuraSpotlight sectionRef={heroRef} id={`s-${section.id}`} className="relative flex min-h-[92vh] items-center justify-center overflow-hidden px-6 py-20 text-center s-bg-base">
      <div className="s-layer-back absolute inset-0"><Particles theme={theme} /></div>
      <motion.div className="absolute inset-0" style={{ y: bgY }}><div className="s-layer-back absolute inset-0"><HeroDecor theme={decorTheme} /></div></motion.div>
      <motion.div className="s-layer-front relative z-10 w-full max-w-3xl" style={{ y: fgY, opacity: fade }}>
        {layout === 'arch' ? (
          <Reveal kind="zoom" className="mb-10">
            {cover ? photo('arch') : (
              <Tilt className="mx-auto w-56" max={14}>
                <div className="mx-auto flex aspect-[4/5] w-56 flex-col items-center justify-end gap-3 pb-8" style={{ borderRadius: '999px 999px 12px 12px', background: `linear-gradient(180deg, ${alpha(theme.accent, 0.35)}, ${alpha(theme.primary, 0.12)})`, border: `1px solid ${alpha(theme.accent, 0.6)}` }}>
                  <span className="s-heading s-pop text-6xl" style={{ color: theme.primary }}>{monogram(values)}</span>
                  <AddPhotoButton field="coverImage" label="Add photo" className="!px-3 !py-1.5 !text-xs" />
                </div>
              </Tilt>
            )}
          </Reveal>
        ) : cover ? <Reveal kind="zoom" className="mb-10">{photo('circle')}</Reveal> : null}
        <Reveal kind="rise" delay={0.15}>{text()}</Reveal>
      </motion.div>
    </AuraSpotlight>
  );
}

// ================================================================== COUNTDOWN

function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

export function CountdownSection(props: SectionProps) {
  const { values, theme } = useSite();
  const target = str(values.eventDate) ? new Date(str(values.eventDate)).getTime() : NaN;
  const now = useNow(!isNaN(target));
  if (isNaN(target)) return null;
  const diff = Math.max(0, target - now);
  const parts = [
    { label: 'Days', v: Math.floor(diff / 864e5) },
    { label: 'Hours', v: Math.floor((diff / 36e5) % 24) },
    { label: 'Minutes', v: Math.floor((diff / 6e4) % 60) },
    { label: 'Seconds', v: Math.floor((diff / 1e3) % 60) },
  ];
  return (
    <Shell {...props}>
      {diff === 0 ? (
        <p className="s-heading text-3xl">The celebration has begun!</p>
      ) : (
        <div className="mx-auto grid max-w-2xl grid-cols-4 gap-2 @md:gap-4" role="timer" aria-label={`${parts[0].v} days to go`}>
          {parts.map((p) => (
            <Tilt key={p.label} max={16}>
              <div className="s-card flex flex-col items-center px-1 py-5 @md:py-7">
                <div className="s-pop relative h-[1.2em] overflow-hidden text-[2rem] @md:text-[3rem]" style={{ fontFamily: 'var(--s-heading)', color: theme.primary, lineHeight: 1.2 }}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span key={p.v} className="block tabular-nums" initial={{ y: '-100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }} transition={{ duration: 0.35 }}>
                      {String(p.v).padStart(2, '0')}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <span className="s-eyebrow mt-2 text-[0.6rem] @md:text-[0.68rem]">{p.label}</span>
              </div>
            </Tilt>
          ))}
        </div>
      )}
    </Shell>
  );
}

// ====================================================================== TEXTS

export function IntroSection(props: SectionProps) {
  const { values, theme } = useSite();
  const text = str(values.message) || interpolate(props.section.body, values);
  const invocationLine = theme.preset === 'noor-e-nikah' ? str(values.bismillahLine) : '';
  const company = theme.preset === 'corporate-elegance' ? str(values.companyIntroduction) : '';
  const objectives = theme.preset === 'corporate-elegance' ? str(values.objectives) : '';
  const highlights = theme.preset === 'corporate-elegance' ? list(values.highlights) : [];
  if (!text && !company && !objectives && !highlights.length) return null;
  return (
    <Shell {...props}>
      {invocationLine && <p dir="auto" className="s-eyebrow mb-5 text-center normal-case tracking-normal" style={{ unicodeBidi: 'plaintext' }}>{invocationLine}</p>}
      {company && <p className="s-eyebrow mb-5">{str(values.companyName)}</p>}
      {text && <Reveal kind={(props.section.style?.animation as string) || 'fade'}>
        <p className="mx-auto max-w-2xl whitespace-pre-line text-lg leading-relaxed @md:text-xl" style={{ fontFamily: 'var(--s-heading)', color: 'var(--s-text)' }}>{text}</p>
      </Reveal>}
      {(company || objectives) && <div className="mx-auto mt-8 grid max-w-4xl gap-4 text-left @2xl:grid-cols-2">
        {company && <Reveal kind="rise"><div className="s-card h-full p-6 @md:p-8"><p className="s-eyebrow mb-3">About the host</p><p className="s-body whitespace-pre-line">{company}</p></div></Reveal>}
        {objectives && <Reveal kind="rise" delay={0.08}><div className="s-card h-full p-6 @md:p-8"><p className="s-eyebrow mb-3">Why we are gathering</p><p className="s-body whitespace-pre-line">{objectives}</p></div></Reveal>}
      </div>}
      {highlights.length > 0 && <ul className="mx-auto mt-6 grid max-w-5xl gap-3 text-left @2xl:grid-cols-3">{highlights.map((item, i) => <Reveal as="li" key={i} delay={i * 0.05} className="s-card h-full px-5 py-5"><span className="s-eyebrow">0{i + 1}</span><p className="s-heading mt-2 text-lg">{item.title}</p>{item.description && <p className="s-muted mt-2 text-sm">{item.description}</p>}</Reveal>)}</ul>}
    </Shell>
  );
}

export function StorySection(props: SectionProps) {
  const { values, theme } = useSite();
  const text = str(values.story) || interpolate(props.section.body, values);
  const img = assetUrl(str(values.storyImage) || null);
  const milestones = theme.preset === 'noor-e-nikah' ? list(values.storyMilestones) : [];
  const canAdd = useCanAdd('storyImage');
  if (!text && !img && !milestones.length) return null;
  const frame = img || canAdd;
  return (
    <Shell {...props}>
      <div className={`grid items-center gap-10 text-left ${frame ? '@3xl:grid-cols-2' : ''}`}>
        {img && (
          <Reveal kind="slide">
            <Tilt className="mx-auto max-w-sm">
        <img src={img} alt={theme.preset === 'noor-e-nikah' ? 'AI-generated concept portrait; replace with your own wedding photo' : ''} className="aspect-[4/5] w-full object-cover" style={{ borderRadius: 'var(--s-radius)', boxShadow: '0 30px 60px -30px rgb(0 0 0 / 0.45)' }} />
            </Tilt>
          </Reveal>
        )}
        {!img && canAdd && <EmptyPhotoFrame field="storyImage" label="Add story photo" className="mx-auto aspect-[4/5] w-full max-w-sm" style={{ borderRadius: 'var(--s-radius)' }} />}
        <Reveal kind="rise" delay={0.1} className={frame ? '' : 'mx-auto max-w-2xl text-center'}>
          <p className="s-body whitespace-pre-line first-letter:float-left first-letter:mr-2 first-letter:text-5xl first-letter:leading-none first-letter:text-[color:var(--s-accent)]" style={{ fontSize: '1.08rem' }}>{text}</p>
        </Reveal>
      </div>
      {milestones.length > 0 && <ol className="noor-story mt-10 grid gap-4 text-left @2xl:grid-cols-3">{milestones.map((item, i) => <Reveal as="li" key={`${item.title}-${i}`} delay={i * 0.06} className="s-card h-full p-5 @md:p-6"><span className="s-eyebrow">{item.time || `CHAPTER 0${i + 1}`}</span>{item.title && <p className="s-heading mt-2 text-xl">{item.title}</p>}{item.description && <p className="s-muted mt-2 text-sm leading-relaxed">{item.description}</p>}</Reveal>)}</ol>}
    </Shell>
  );
}

export function GiftsSection(props: SectionProps) {
  const { values, theme } = useSite();
  const text = str(values.giftInfo) || interpolate(props.section.body, values);
  if (!text) return null;
  return (
    <Shell {...props}>
      <Reveal kind="zoom">
        <Tilt className="mx-auto max-w-xl">
          <div className="s-card px-8 py-10">
            <div className="s-pop mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full text-2xl" style={{ background: alpha(theme.accent, 0.18) }} aria-hidden="true">🎁</div>
            <p className="s-body whitespace-pre-line">{text}</p>
          </div>
        </Tilt>
      </Reveal>
    </Shell>
  );
}

// ==================================================================== GALLERY

export function GallerySection(props: SectionProps) {
  const { values, theme } = useSite();
  const pics = images(values.gallery).map((p) => assetUrl(p)!).filter(Boolean);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((i) => (i === null ? i : (i + 1) % pics.length));
      if (e.key === 'ArrowLeft') setOpen((i) => (i === null ? i : (i - 1 + pics.length) % pics.length));
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, pics.length]);
  const canAdd = useCanAdd('gallery');
  if (!pics.length && !canAdd && theme.preset !== 'corporate-elegance') return null;
  if (!pics.length) {
    return (
      <Shell {...props}>
        <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-3 @2xl:gap-4">
          {[0, 1, 2].map((i) => canAdd ? (
            <EmptyPhotoFrame key={i} field="gallery" label="Add photos" className={`aspect-[3/4] ${i === 2 ? 'col-span-2 @2xl:col-span-1' : ''}`} style={{ borderRadius: 'var(--s-radius)' }} />
          ) : <div key={i} className={`ce-gallery-placeholder aspect-[3/4] ${i === 2 ? 'col-span-2 @2xl:col-span-1' : ''}`}><span>EVENT MOMENT · 0{i + 1}</span></div>)}
        </div>
      </Shell>
    );
  }
  return (
    <Shell {...props}>
      <div className="columns-2 gap-3 @2xl:columns-3 @2xl:gap-4">
        {pics.map((src, i) => (
          <Reveal key={src + i} kind="zoom" delay={(i % 6) * 0.06} className="mb-3 break-inside-avoid @2xl:mb-4">
            <Tilt max={12} idle={false} tap={false}>
              <button type="button" onClick={() => setOpen(i)} className="block w-full overflow-hidden" style={{ borderRadius: 'var(--s-radius)' }} aria-label={`Open photo ${i + 1}`}>
                <img src={src} alt={theme.preset === 'noor-e-nikah' ? `AI-generated wedding concept image ${i + 1}; replace before publishing` : ''} loading="lazy" className="w-full transition-transform duration-700 hover:scale-105" />
              </button>
            </Tilt>
          </Reveal>
        ))}
      </div>
      <div className="mt-6 text-center"><AddPhotoButton field="gallery" label="Add more photos" /></div>
      <AnimatePresence>
        {open !== null && (
          <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)} role="dialog" aria-label="Photo viewer">
            <motion.img key={open} src={pics[open]} alt="" className="max-h-[86vh] max-w-full rounded-lg object-contain" initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} onClick={(e) => e.stopPropagation()} />
            {pics.length > 1 && (
              <>
                <button type="button" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + pics.length) % pics.length); }} className="absolute left-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/15 text-2xl text-white">‹</button>
                <button type="button" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % pics.length); }} className="absolute right-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-white/15 text-2xl text-white">›</button>
              </>
            )}
            <button type="button" aria-label="Close" className="absolute right-4 top-4 h-10 w-10 rounded-full bg-white/15 text-xl text-white">×</button>
          </motion.div>
        )}
      </AnimatePresence>
    </Shell>
  );
}

// ==================================================================== DETAILS

function InfoCard({ icon, title, children, delay }: { icon: string; title: string; children: ReactNode; delay: number }) {
  const { theme } = useSite();
  return (
    <Reveal kind="rise" delay={delay}>
      <Tilt max={12} className="h-full">
        <div className="s-card flex h-full flex-col items-center px-6 py-8 text-center">
          <span className="s-pop mb-4 flex h-12 w-12 items-center justify-center rounded-full text-lg" style={{ background: alpha(theme.accent, 0.16), color: theme.primary }} aria-hidden="true">{icon}</span>
          <p className="s-eyebrow mb-2">{title}</p>
          <div className="text-[0.98rem] leading-relaxed" style={{ color: 'var(--s-text)' }}>{children}</div>
        </div>
      </Tilt>
    </Reveal>
  );
}

export function EventDetailsSection(props: SectionProps) {
  const { values } = useSite();
  const date = str(values.eventDate);
  const end = str(values.endDate);
  const venue = str(values.venue);
  const address = str(values.venueAddress);
  if (!date && !venue) return null;
  const title = str(values.title) || str(values.hostNames) || 'Celebration';
  return (
    <Shell {...props}>
      <div className="grid gap-4 @2xl:grid-cols-3">
        <InfoCard icon="✦" title="Date" delay={0}>
          {date ? <><p className="s-heading text-2xl">{new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</p><p className="s-muted">{new Date(date).toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric' })}</p></> : <p className="s-muted">To be announced</p>}
        </InfoCard>
        <InfoCard icon="◷" title="Time" delay={0.08}>
          {date ? <><p className="s-heading text-2xl">{timeOf(date)}</p><p className="s-muted">{end ? `until ${timeOf(end)}` : 'Please arrive a little early'}</p></> : <p className="s-muted">To be announced</p>}
        </InfoCard>
        <InfoCard icon="⌖" title="Venue" delay={0.16}>
          <p className="s-heading text-xl">{venue || 'To be announced'}</p>
          {address && <p className="s-muted mt-1 whitespace-pre-line text-sm">{address}</p>}
        </InfoCard>
      </div>
      {date && (
        <Reveal kind="fade" delay={0.2} className="mt-8">
          <a className="s-btn-ghost" href={icsFor(title, date, end || null, [venue, address].filter(Boolean).join(', '))} download="invitation.ics">＋ Add to calendar</a>
        </Reveal>
      )}
    </Shell>
  );
}

export function ScheduleSection(props: SectionProps) {
  const { values, theme } = useSite();
  const items = list(values.schedule);
  if (!items.length) return null;
  return (
    <Shell {...props}>
      <ol className="relative mx-auto max-w-3xl text-left">
        <span className="absolute bottom-2 left-[19px] top-2 w-px @2xl:left-1/2" style={{ background: alpha(theme.accent, 0.5) }} aria-hidden="true" />
        {items.map((item, i) => (
          <Reveal as="li" key={i} kind={i % 2 ? 'rise' : 'slide'} delay={i * 0.06} className={`relative mb-8 pl-14 @2xl:w-1/2 @2xl:pl-0 ${i % 2 ? '@2xl:ml-auto @2xl:pl-12' : '@2xl:pr-12 @2xl:text-right'}`}>
            <span className={`absolute left-[11px] top-5 h-[17px] w-[17px] rounded-full ${i % 2 ? '@2xl:-left-[8.5px]' : '@2xl:left-auto @2xl:-right-[8.5px]'}`} style={{ background: theme.background, border: `3px solid ${theme.accent}` }} aria-hidden="true" />
            <Tilt max={10}>
              <div className="s-card px-5 py-4">
                {(item.time || item.endTime) && <p className="s-eyebrow mb-1">{[item.time, item.endTime].filter(Boolean).join(' – ')}</p>}
                {(item.image || item.icon) && <div className="mb-3 flex items-center gap-3">{item.image && <img src={assetUrl(item.image)} alt="" loading="lazy" className="h-11 w-11 rounded-lg object-cover" />}{item.icon && <span className="flex h-10 w-10 items-center justify-center rounded-xl text-lg" style={{ background: 'color-mix(in srgb, var(--s-accent) 14%, transparent)', color: 'var(--s-accent)' }}>{item.icon}</span>}</div>}
                {item.title && <p className="s-heading s-pop-sm text-xl">{item.title}</p>}
                {item.subtitle && <p className="s-eyebrow mt-1 text-[0.62rem]">{item.subtitle}</p>}
                {item.description && <p className="s-muted mt-1 text-sm leading-relaxed">{item.description}</p>}
              </div>
            </Tilt>
          </Reveal>
        ))}
      </ol>
    </Shell>
  );
}

export function SpeakersSection(props: SectionProps) {
  const { values, theme } = useSite();
  const items = list(values.speakers);
  if (!items.length) return null;
  return (
    <Shell {...props}>
      <div className="grid gap-5 @xl:grid-cols-2 @4xl:grid-cols-3">
        {items.map((s, i) => (
          <Reveal key={i} kind="rise" delay={i * 0.07}>
            <Tilt className="h-full" max={14}>
              <div className="s-card flex h-full flex-col items-center px-6 py-8">
                {s.image ? <img src={assetUrl(s.image)} alt="" className="s-pop mb-4 h-24 w-24 rounded-full object-cover" /> : (
                  <span className="s-pop mb-4 flex h-24 w-24 items-center justify-center rounded-full text-2xl" style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.accent})`, color: theme.background, fontFamily: 'var(--s-heading)' }}>
                    {(s.title ?? '?').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(-2).map((w) => w[0]).join('')}
                  </span>
                )}
                <p className="s-heading text-xl">{s.title}</p>
                {s.subtitle && <p className="s-eyebrow mt-1 text-[0.62rem]">{s.subtitle}</p>}
                {s.description && <p className="s-muted mt-3 text-sm leading-relaxed">{s.description}</p>}
                {s.url && <a href={s.url} target="_blank" rel="noopener noreferrer" className="s-eyebrow mt-4 underline underline-offset-4">Professional profile</a>}
              </div>
            </Tilt>
          </Reveal>
        ))}
      </div>
    </Shell>
  );
}

export function SponsorsSection(props: SectionProps) {
  const { values } = useSite();
  const sponsors = list(values.sponsors);
  if (!sponsors.length) return null;
  return <Shell {...props}>
    <div className="grid gap-4 @2xl:grid-cols-3">
      {sponsors.map((sponsor, i) => <Reveal key={i} delay={i * 0.06}>
        <Tilt className="h-full" max={8}>
          <div className="s-card flex h-full min-h-48 flex-col items-center justify-center px-6 py-8 text-center">
            {sponsor.image ? <img src={assetUrl(sponsor.image)} alt={`${sponsor.title ?? 'Sponsor'} logo`} loading="lazy" className="mb-4 h-14 max-w-40 object-contain" /> : <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border text-xl font-semibold" style={{ borderColor: 'var(--s-line)', color: 'var(--s-accent)' }}>{(sponsor.title ?? '✦').slice(0, 1).toUpperCase()}</span>}
            {sponsor.subtitle && <p className="s-eyebrow mb-2 text-[0.62rem]">{sponsor.subtitle}</p>}
            <p className="s-heading text-lg">{sponsor.title}</p>
            {sponsor.description && <p className="s-muted mt-2 text-sm">{sponsor.description}</p>}
            {sponsor.url && <a href={sponsor.url} target="_blank" rel="noopener noreferrer" className="s-eyebrow mt-4 underline underline-offset-4">Visit partner</a>}
          </div>
        </Tilt>
      </Reveal>)}
    </div>
  </Shell>;
}

export function LocationSection(props: SectionProps) {
  const { values, payload, theme } = useSite();
  const venue = str(values.venue);
  const address = str(values.venueAddress);
  const mapUrl = str(values.mapUrl);
  const parking = str(values.parkingInfo);
  const venueImage = assetUrl(str(values.venueImage) || null);
  const canAddVenueImage = useCanAdd('venueImage');
  if (!venue && !address) return null;
  const query = [venue, address].filter(Boolean).join(', ');
  const showMap = props.section.config?.showMap !== false && payload.mode !== 'template';
  return (
    <Shell {...props}>
      <div className={`grid items-stretch gap-6 text-left ${showMap ? '@3xl:grid-cols-[1fr_1.4fr]' : ''}`}>
        <Reveal kind="slide">
          <Tilt max={8} className="h-full">
            <div className="s-card flex h-full flex-col justify-center px-7 py-8">
              <p className="s-eyebrow mb-2">Venue</p>
              <p className="s-heading s-pop-sm text-2xl">{venue}</p>
              {address && <p className="s-muted mt-2 whitespace-pre-line">{address}</p>}
              {parking && <p className="s-muted mt-4 border-t pt-4 text-sm" style={{ borderColor: 'var(--s-line)' }}><strong className="s-eyebrow mr-2 text-[0.62rem]">PARKING</strong>{parking}</p>}
              {venueImage && <img src={venueImage} alt={theme.preset === 'noor-e-nikah' ? 'AI-generated venue concept; replace with your actual venue photo' : `Venue: ${venue}`} loading="lazy" className="mt-5 max-h-44 w-full rounded-xl object-cover" />}
              {!venueImage && theme.preset === 'corporate-elegance' && canAddVenueImage && <EmptyPhotoFrame field="venueImage" label="Add venue photo" className="mt-5 aspect-[16/7] rounded-xl" />}
              <div className="s-pop-sm mt-6 flex flex-wrap gap-3">
                <a className="s-btn" href={mapUrl || mapsSearchUrl(query)} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>
              </div>
            </div>
          </Tilt>
        </Reveal>
        {showMap ? (
          <Reveal kind="zoom" className="overflow-hidden" >
            <iframe title={`Map of ${venue || address}`} src={mapsEmbedUrl(query)} className="h-72 w-full @3xl:h-full @3xl:min-h-[320px]" style={{ border: 0, borderRadius: 'var(--s-radius)' }} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </Reveal>
        ) : null}
      </div>
    </Shell>
  );
}

export function DressCodeSection(props: SectionProps) {
  const { values, theme } = useSite();
  const code = str(values.dressCode);
  const note = str(values.dressCodeNote) || interpolate(props.section.body, values);
  if (!code && !note) return null;
  return (
    <Shell {...props}>
      <Reveal kind="zoom">
        <Tilt max={8} glare={false} className="mx-auto max-w-2xl">
        {code && <p className="s-heading s-pop-sm text-3xl @md:text-4xl">{code}</p>}
        {note && <p className="s-body mx-auto mt-4 max-w-xl">{note}</p>}
        <div className="mt-8 flex justify-center gap-3" aria-hidden="true">
          {[theme.primary, theme.accent, theme.surface, theme.background].map((c, i) => (
            <span key={i} className="s-swatch h-10 w-10 rounded-full" style={{ background: c, border: `1px solid ${alpha(theme.accent, 0.4)}` }} />
          ))}
        </div>
        </Tilt>
      </Reveal>
    </Shell>
  );
}

export function FaqSection(props: SectionProps) {
  const { values } = useSite();
  const faqs = list(values.faqs);
  if (!faqs.length) return null;
  return (
    <Shell {...props} fallbackTitle="Questions & answers">
      <Reveal kind="rise" className="mx-auto max-w-3xl">
       <Tilt max={4} idle={false} tap={false}>
       <div className="s-card divide-y text-left">
        {faqs.map((q, i) => (
          <details key={i} className="group px-6 py-4" style={{ borderColor: 'var(--s-line)' }}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold" style={{ color: 'var(--s-primary)' }}>
              {q.title}
              <span className="text-xl transition-transform group-open:rotate-45" style={{ color: 'var(--s-accent)' }} aria-hidden="true">+</span>
            </summary>
            <p className="s-body pt-2">{q.description}</p>
          </details>
        ))}
       </div>
       </Tilt>
      </Reveal>
    </Shell>
  );
}

export function ContactSection(props: SectionProps) {
  const { values, theme } = useSite();
  const name = str(values.contactName);
  const phone = str(values.contactPhone);
  const email = str(values.contactEmail);
  const socialLinks = theme.preset === 'corporate-elegance' ? list(values.socialLinks) : [];
  if (!name && !phone && !email && !socialLinks.length) return null;
  return (
    <Shell {...props}>
      <Reveal kind="rise" className="mx-auto max-w-lg">
        <Tilt max={10}>
          <div className="s-card px-8 py-8">
            {name && <p className="s-heading s-pop-sm text-2xl">{name}</p>}
            <div className="s-pop-sm mt-5 flex flex-wrap justify-center gap-3">
              {phone && <a className="s-btn-ghost" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>☎ {phone}</a>}
              {email && <a className="s-btn-ghost" href={`mailto:${email}`}>✉ {email}</a>}
            </div>
            {socialLinks.length > 0 && <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2">{socialLinks.filter((item) => item.title && item.url).map((item, i) => <a key={i} className="s-eyebrow text-[0.62rem] underline underline-offset-4" href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a>)}</div>}
          </div>
        </Tilt>
      </Reveal>
    </Shell>
  );
}

export function FooterSection({ section }: SectionProps) {
  const { values, theme } = useSite();
  const text = interpolate(section.body, values) || str(values.hostNames);
  const corporate = theme.preset === 'corporate-elegance';
  const logo = corporate ? assetUrl(str(values.companyLogo) || null) : null;
  const date = str(values.eventDate);
  const venue = str(values.venue);
  return (
    <footer className="relative overflow-hidden px-6 py-16 text-center" style={{ background: theme.primary, color: theme.background }}>
      <Particles theme={theme} density={0.5} />
      {logo ? <img src={logo} alt={`${str(values.companyName)} logo`} className="relative mx-auto mb-5 max-h-14 max-w-40 object-contain" /> : <p className="s-spin-hover relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-xl" style={{ border: `1px solid ${alpha(theme.background, 0.5)}`, fontFamily: 'var(--s-heading)' }}>{monogram(values)}</p>}
      {text && <p className="relative text-[calc(1.4rem*var(--s-heading-scale))]" style={{ fontFamily: 'var(--s-heading)' }}>{text}</p>}
      {corporate && <p className="relative mt-3 text-sm opacity-75">{[date && longDate(date), venue].filter(Boolean).join(' · ')}</p>}
      <p className="relative mt-8 text-[11px] uppercase tracking-[0.3em] opacity-60">Powered by InviteAura</p>
    </footer>
  );
}
