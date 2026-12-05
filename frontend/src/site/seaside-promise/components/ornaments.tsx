import { motion } from 'framer-motion';
import { Reveal, useSite } from '../../SiteContext';

/** A thin gold wave that draws itself when it scrolls into view. */
export function WaveLine({ className = '', light = false }: { className?: string; light?: boolean }) {
  const { scrollRoot, reduceMotion, theme } = useSite();
  const still = reduceMotion || theme.animation === 'none';
  return (
    <svg viewBox="0 0 160 14" className={`mx-auto h-3.5 w-40 ${className}`} fill="none" aria-hidden="true">
      <motion.path
        d="M2 7c13 0 13-5 26-5s13 10 26 10 13-10 26-10 13 10 26 10 13-10 26-10 13 5 26 5"
        stroke={light ? 'var(--sp-gold-soft)' : 'var(--sp-gold)'}
        strokeWidth="1"
        initial={still ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, root: scrollRoot ?? undefined }}
        transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

export function Heading({ eyebrow, title, light = false, align = 'center' }: { eyebrow?: string; title: string; light?: boolean; align?: 'center' | 'left' }) {
  return (
    <Reveal kind="rise" className={`mb-14 @3xl:mb-20 ${align === 'center' ? 'text-center' : 'text-left'}`}>
      {eyebrow && <p className="sp-eyebrow mb-4" style={light ? { color: 'var(--sp-gold-soft)' } : undefined}>{eyebrow}</p>}
      <h2 className="sp-title" style={light ? { color: 'var(--sp-pearl)' } : undefined}>{title}</h2>
      <WaveLine light={light} className={`mt-6 ${align === 'left' ? 'ml-0!' : ''}`} />
    </Reveal>
  );
}

const PATHS = {
  calendar: 'M4 7h16M4 7v12h16V7M4 7V5h16v2M8 3v4M16 3v4',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  hanger: 'M12 6a2 2 0 1 1 2 2c-1 0-2 .7-2 2l9 6.5c.7.5.4 1.5-.5 1.5h-17c-.9 0-1.2-1-.5-1.5L12 10',
  shell: 'M12 20c-5 0-8-4-8-8 0-4 3.5-8 8-8s8 4 8 8c0 4-3 8-8 8zM12 20V4M12 20 6 7M12 20l6-13M12 20 3.6 11M12 20l8.4-9',
  plate: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 5v5a2 2 0 0 0 2 2v7M4 5v5M22 5c-1.5 0-2.5 2-2.5 5h2.5v9',
  star: 'M12 3l2.4 5.6 6 .5-4.6 4 1.4 5.9L12 16l-5.2 3 1.4-5.9-4.6-4 6-.5z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  mail: 'M3 6h18v12H3zM3 6l9 7 9-7',
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Layered animated sea, used at the bottom of dark bands. */
export function SeaBand({ className = '' }: { className?: string }) {
  const wave = (y: number, amp: number) => `M0 ${y} ${Array.from({ length: 8 }, (_, i) => `Q ${i * 200 + 50} ${y - amp} ${i * 200 + 100} ${y} T ${i * 200 + 200} ${y}`).join(' ')} V 80 H 0 Z`;
  return (
    <div className={`pointer-events-none absolute inset-x-0 bottom-0 h-20 overflow-hidden ${className}`} aria-hidden="true">
      <svg className="sp-waves slow bottom-0 h-full" viewBox="0 0 1600 80" preserveAspectRatio="none"><path d={wave(34, 14)} fill="var(--sp-turq)" opacity="0.35" /></svg>
      <svg className="sp-waves bottom-0 h-full" viewBox="0 0 1600 80" preserveAspectRatio="none"><path d={wave(48, 10)} fill="var(--sp-teal)" opacity="0.55" /></svg>
      <svg className="sp-waves slow bottom-0 h-full" viewBox="0 0 1600 80" preserveAspectRatio="none" style={{ animationDirection: 'reverse' }}><path d={wave(60, 8)} fill="var(--sp-deep)" /></svg>
    </div>
  );
}

/** Fine sand grain texture as an inline SVG filter (no image file). */
export function Grain() {
  return (
    <svg className="sp-grain h-full w-full" aria-hidden="true">
      <filter id="sp-grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.35  0 0 0 0 0.2  0 0 0 0.55 0" /></filter>
      <rect width="100%" height="100%" filter="url(#sp-grain)" />
    </svg>
  );
}
