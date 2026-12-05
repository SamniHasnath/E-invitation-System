import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, type HTMLMotionProps, type Variants } from 'framer-motion';

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * Counts a number up from 0 when it first scrolls into view.
 * Accepts numbers or numeric strings with a prefix/suffix ("85%", "$1,200", "12 / 40").
 * Anything non-numeric is shown as-is. Screen readers always get the final value.
 */
export function CountUp({ value, duration = 1.1 }: { value: ReactNode; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const reduced = useReducedMotion();
  const text = typeof value === 'number' || typeof value === 'string' ? String(value) : null;
  const match = text?.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/s) ?? null;
  const target = match ? Number(match[2].replace(/,/g, '')) : NaN;
  const decimals = match && match[2].includes('.') ? match[2].split('.')[1].length : 0;
  const grouped = !!match && match[2].includes(',');
  const [shown, setShown] = useState(reduced || !match ? target : 0);

  useEffect(() => {
    if (!match || !Number.isFinite(target)) return;
    if (reduced) {
      setShown(target);
      return;
    }
    if (!inView) return;
    const controls = animate(0, target, { duration, ease: EASE_OUT, onUpdate: setShown });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, target, reduced, duration]);

  if (!match || !Number.isFinite(target)) return <>{value}</>;
  const formatted = grouped
    ? shown.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : shown.toFixed(decimals);
  return (
    <span ref={ref}>
      <span aria-hidden="true">{match[1]}{formatted}{match[3]}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

/** Container + item variants: children fade/slide in one after another. */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE_OUT } },
};

/**
 * Card that tilts gently toward the pointer in 3D and lifts on hover.
 * Mouse/pen only (touch scrolls normally); flat for reduced-motion users.
 */
export function TiltCard({ children, className = '', max = 6, ...rest }: { children: ReactNode; className?: string; max?: number } & Omit<HTMLMotionProps<'article'>, 'children'>) {
  const reduced = useReducedMotion();
  const rx = useSpring(0, { stiffness: 220, damping: 20 });
  const ry = useSpring(0, { stiffness: 220, damping: 20 });
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);
  const glow = useMotionTemplate`radial-gradient(420px circle at ${glowX}% ${glowY}%, color-mix(in srgb, var(--color-brand) 12%, transparent), transparent 45%)`;

  function onMove(e: React.PointerEvent<HTMLElement>) {
    if (reduced || e.pointerType === 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * max * 2);
    rx.set(-(py - 0.5) * max * 2);
    glowX.set(px * 100);
    glowY.set(py * 100);
  }
  function onLeave() {
    rx.set(0);
    ry.set(0);
  }

  return (
    <motion.article
      {...rest}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      whileHover={reduced ? undefined : { y: -6 }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000, transformStyle: 'preserve-3d' }}
      className={`relative ${className}`}
    >
      {children}
      <motion.span className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: glow }} aria-hidden="true" />
    </motion.article>
  );
}

/** Fades its content up when it scrolls into view (once). */
export function FadeIn({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}
