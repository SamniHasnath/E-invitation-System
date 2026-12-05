import { Component, lazy, Suspense, useMemo, useRef, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { assetUrl } from '../../../services/api/domain';
import { useSite } from '../../SiteContext';
import { interpolate, longDate, str, timeOf } from '../../theme';
import type { SiteSection } from '../../types';
import { hasWebGL, useCountdown, useHeroScroll } from '../animations/hooks';
import { coupleNames } from './data';

const BeachScene = lazy(() => import('../scenes/BeachScene'));

/** Painted sunset beach: shown while the 3D scene loads, if WebGL is missing, or if it fails. */
export function CssBeach({ cover }: { cover?: string }) {
  if (cover) return <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />;
  return (
    <div className="sp-css-beach" aria-hidden="true">
      <div className="sp-css-sun" />
      <div className="sp-css-sea" />
      <div className="sp-css-glint" />
      <div className="sp-css-sand" />
    </div>
  );
}

/** If WebGL crashes at runtime, keep the painted beach instead of a blank hero. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export function Hero({ section, height, onScrollTo }: { section: SiteSection; height: number | null; onScrollTo: (type: string) => void }) {
  const { values, theme, scrollRoot, reduceMotion, ready } = useSite();
  const ref = useRef<HTMLElement>(null);
  const { progress, visible } = useHeroScroll(ref, scrollRoot);
  const webgl = useMemo(hasWebGL, []);
  const { bride, groom } = coupleNames(values, section.title);
  const lead = interpolate(section.subtitle, values) || 'are getting married';
  const date = str(values.eventDate);
  const t = useCountdown(date);
  const compact = typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 700);
  const cover = assetUrl(str(values.coverImage) || null);
  const calm = reduceMotion || theme.animation === 'none';
  const show = (delay: number) => ({
    initial: calm ? false : { opacity: 0, y: 18 },
    animate: ready === false ? undefined : { opacity: 1, y: 0 },
    transition: { duration: 1.2, delay: 0.6 + delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section
      ref={ref}
      id={`s-${section.id}`}
      data-sp="HERO"
      className="relative isolate flex flex-col items-center overflow-hidden text-center"
      style={{ height: height ? Math.max(560, height) : '100svh', minHeight: 560, background: '#f3c7a0' }}
    >
      <div className="absolute inset-0 -z-10">
        {webgl && !cover ? (
          <SceneBoundary fallback={<CssBeach />}>
            <Suspense fallback={<CssBeach />}>
              <BeachScene
                colors={{ teal: theme.primary, gold: theme.accent, pearl: theme.background }}
                ready={ready !== false}
                active={visible}
                progress={progress}
                compact={compact}
                calm={calm}
              />
            </Suspense>
          </SceneBoundary>
        ) : <CssBeach cover={cover} />}
        {/* soft tint so the text always reads over the sky */}
        <div className="pointer-events-none absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(14 40 46 / .26) 0%, transparent 32%, transparent 64%, rgb(40 28 14 / .32) 100%)' }} />
      </div>

      <div className="sp-hero-text relative mt-[11vh] flex flex-col items-center px-6 text-white @3xl:mt-[9vh]" style={height ? { marginTop: height * 0.1 } : undefined}>
        <motion.p className="sp-eyebrow" style={{ color: '#fff6e6' }} {...show(0)}>Together with their families</motion.p>
        <motion.h1 className="sp-script mt-4 text-[3.4rem] leading-[1.05] @xl:text-7xl @5xl:text-[6.2rem]" {...show(0.2)}>
          {bride}{groom && <><span className="mx-3 text-[0.6em] @xl:mx-4" style={{ color: 'var(--sp-gold-soft)' }}>&amp;</span>{groom}</>}
        </motion.h1>
        <motion.p className="sp-eyebrow mt-4" style={{ color: '#fff6e6' }} {...show(0.4)}>{lead}</motion.p>
      </div>

      <div className="sp-hero-text relative mt-auto mb-24 flex flex-col items-center px-6 text-white @3xl:mb-28">
        {date && (
          <motion.p className="sp-serif text-xl italic @3xl:text-2xl" {...show(0.55)}>
            {longDate(date)}{timeOf(date) ? ` · ${timeOf(date)}` : ''}
          </motion.p>
        )}
        {t && !t.done && (
          <motion.div className="mt-4 flex items-stretch divide-x divide-white/30 border-y border-white/30 py-2" role="timer" aria-label="Countdown to the wedding" {...show(0.7)}>
            {([[t.days, 'Days'], [t.hours, 'Hours'], [t.minutes, 'Min'], [t.seconds, 'Sec']] as const).map(([n, l]) => (
              <div key={l} className="px-4 @xl:px-6">
                <div className="sp-serif text-2xl tabular-nums @xl:text-3xl">{String(n).padStart(2, '0')}</div>
                <div className="text-[0.55rem] tracking-[0.3em] uppercase opacity-80">{l}</div>
              </div>
            ))}
          </motion.div>
        )}
        {t?.done && <motion.p className="sp-serif mt-4 text-2xl italic" {...show(0.7)}>Today is the day</motion.p>}
      </div>

      <motion.button
        type="button"
        onClick={() => onScrollTo('INTRO')}
        className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-white"
        aria-label="Scroll to the invitation"
        {...show(1)}
      >
        <span className="text-[0.55rem] tracking-[0.35em] uppercase opacity-85">Scroll</span>
        <span className="sp-cue block h-8 w-px bg-white/80" />
      </motion.button>
    </section>
  );
}
