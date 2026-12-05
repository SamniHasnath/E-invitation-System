import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useSite } from './SiteContext';
import { alpha } from './theme';

/** Deterministic pseudo-random 0..1 so renders are stable (no Math.random in render). */
const rand = (n: number) => {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

/** True when the template asked for no motion or the visitor's OS prefers reduced motion. */
export function useCalm() {
  const { theme, reduceMotion } = useSite();
  return reduceMotion || theme.animation === 'none';
}

/**
 * Reveals text letter by letter (blur → sharp, rising). Screen readers get the
 * plain text once; the animated letters are hidden from them.
 */
export function LetterReveal({ text, delay = 0, className }: { text: string; delay?: number; className?: string }) {
  const calm = useCalm();
  const { theme, ready } = useSite();
  if (calm) return <span className={className}>{text}</span>;
  const step = theme.animation === 'rich' ? 0.06 : 0.04;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {Array.from(text).map((ch, i) => (
          <motion.span
            key={i}
            className="inline-block whitespace-pre"
            initial={{ opacity: 0, y: '0.35em', filter: 'blur(8px)' }}
            animate={ready === false ? undefined : { opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.7, delay: delay + i * step, ease: [0.22, 1, 0.36, 1] }}
          >
            {ch}
          </motion.span>
        ))}
      </span>
    </span>
  );
}

/** A one-shot confetti burst from the centre of its (relative) parent. */
export function ConfettiBurst({ pieces = 42 }: { pieces?: number }) {
  const calm = useCalm();
  const { theme } = useSite();
  if (calm) return null;
  const colors = [theme.primary, theme.accent, alpha(theme.accent, 0.7), '#F2C14E', '#F28FAD', '#7FC8F8'];
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-visible" aria-hidden="true" data-testid="confetti">
      {Array.from({ length: pieces }, (_, i) => {
        const angle = rand(i + 1) * Math.PI * 2;
        const dist = 90 + rand(i + 7) * 170;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist * 0.7 - 60;
        const w = 6 + rand(i + 3) * 6;
        const round = i % 3 === 0;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/3"
            style={{ width: w, height: round ? w : w * 0.45, background: colors[i % colors.length], borderRadius: round ? '50%' : 2 }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
            animate={{ x: [0, x, x * 1.08], y: [0, y, y + 160], opacity: [1, 1, 0], rotate: rand(i + 11) * 720 - 360, scale: [0.6, 1, 0.9] }}
            transition={{ duration: 1.6 + rand(i + 5) * 0.8, ease: [0.16, 1, 0.3, 1], times: [0, 0.45, 1] }}
          />
        );
      })}
    </div>
  );
}

/**
 * Hero scroll parallax: the background drifts slower than the page, and the
 * text rises and fades a little as the visitor scrolls past.
 */
export function useHeroParallax() {
  const { scrollRoot } = useSite();
  const calm = useCalm();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, container: scrollRoot ?? undefined, offset: ['start start', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], calm ? ['0%', '0%'] : ['0%', '28%']);
  const fgY = useTransform(scrollYProgress, [0, 1], calm ? ['0%', '0%'] : ['0%', '-14%']);
  const fade = useTransform(scrollYProgress, [0, 0.85], calm ? [1, 1] : [1, 0.15]);
  return { ref, bgY, fgY, fade };
}

/**
 * A soft glow of the accent colour that follows the mouse across the hero.
 * Updates CSS variables directly (no React re-render per move); mouse/pen only.
 */
export function AuraSpotlight({ children, className, style, sectionRef, id }: { children: ReactNode; className?: string; style?: React.CSSProperties; sectionRef?: React.Ref<HTMLElement>; id?: string }) {
  const calm = useCalm();
  const { theme } = useSite();
  const depth = theme.effects3d && !calm;
  const own = useRef<HTMLElement | null>(null);
  const setRef = (el: HTMLElement | null) => {
    own.current = el;
    if (typeof sectionRef === 'function') sectionRef(el);
    else if (sectionRef) (sectionRef as React.MutableRefObject<HTMLElement | null>).current = el;
  };
  // Phones: tilting the device moves the hero layers.
  useEffect(() => {
    if (!depth || typeof window === 'undefined') return;
    const onTilt = (e: DeviceOrientationEvent) => {
      const el = own.current;
      if (!el || e.gamma == null || e.beta == null) return;
      el.style.setProperty('--hx', Math.max(-1, Math.min(1, e.gamma / 25)).toFixed(3));
      el.style.setProperty('--hy', Math.max(-1, Math.min(1, (e.beta - 45) / 25)).toFixed(3));
    };
    window.addEventListener('deviceorientation', onTilt);
    return () => window.removeEventListener('deviceorientation', onTilt);
  }, [depth]);
  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (calm || e.pointerType === 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--aura-x', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--aura-y', `${e.clientY - r.top}px`);
    e.currentTarget.style.setProperty('--aura-o', '1');
    if (depth) {
      e.currentTarget.style.setProperty('--hx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
      e.currentTarget.style.setProperty('--hy', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
    }
  };
  const onLeave = (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty('--aura-o', '0');
    e.currentTarget.style.setProperty('--hx', '0');
    e.currentTarget.style.setProperty('--hy', '0');
  };
  return (
    <section ref={setRef} id={id} className={`${className ?? ''} ${depth ? 's-hero3d' : ''}`} style={style} onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
      {!calm && (
        <div
          className="pointer-events-none absolute inset-0 z-[5] transition-opacity duration-500"
          style={{ opacity: 'var(--aura-o, 0)', background: `radial-gradient(380px circle at var(--aura-x, 50%) var(--aura-y, 50%), ${alpha(theme.accent, 0.22)}, transparent 60%)` }}
          aria-hidden="true"
        />
      )}
    </section>
  );
}
