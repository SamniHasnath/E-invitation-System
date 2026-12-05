import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { EASE_OUT } from '../../components/ui/Motion';
import { PhoneMockup, SLIDES } from '../../auth/components/AuthShowcase';

/* ------------------------------------------------------------------
   Motion building blocks for the public home page.
   All 3D is CSS 3D transforms driven by Framer Motion (no WebGL),
   so it stays light. Everything calms down for reduced-motion users.
   ------------------------------------------------------------------ */

/** Thin maroon bar at the very top showing how far the page is scrolled. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  return <motion.div className="fixed inset-x-0 top-0 z-50 h-[3px] origin-left bg-brand" style={{ scaleX }} aria-hidden="true" />;
}

/** Heading whose words flip up into place in 3D, one after another. */
export function FlipWords({ text, className = '', delay = 0 }: { text: string; className?: string; delay?: number }) {
  const words = text.split(' ');
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-visible" aria-hidden="true">
          <motion.span
            className="inline-block"
            style={{ transformPerspective: 600, transformOrigin: '50% 100%' }}
            initial={{ rotateX: -90, opacity: 0, y: 24 }}
            animate={{ rotateX: 0, opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE_OUT, delay: delay + i * 0.09 }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </span>
  );
}

/** Wraps a button/link so it is gently pulled toward the pointer. */
export function Magnetic({ children, strength = 0.3 }: { children: ReactNode; strength?: number }) {
  const reduced = useReducedMotion();
  const x = useSpring(0, { stiffness: 200, damping: 15 });
  const y = useSpring(0, { stiffness: 200, damping: 15 });
  return (
    <motion.div
      className="inline-flex"
      style={{ x, y }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType === 'touch') return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Pointer position over the whole window, as springy values from -0.5 to 0.5. */
export function usePointer() {
  const reduced = useReducedMotion();
  const mx = useSpring(0, { stiffness: 60, damping: 18 });
  const my = useSpring(0, { stiffness: 60, damping: 18 });
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced, mx, my]);
  return { mx, my };
}

/** A phone mockup floating at a 3D angle that drifts with the pointer (depth = how much). */
export function FloatingPhone({
  slideIndex,
  mx,
  my,
  depth,
  rotate,
  className,
  delay = 0,
}: {
  slideIndex: number;
  mx: MotionValue<number>;
  my: MotionValue<number>;
  depth: number;
  rotate: { y: number; z: number };
  className: string;
  delay?: number;
}) {
  const x = useTransform(mx, [-0.5, 0.5], [-depth, depth]);
  const y = useTransform(my, [-0.5, 0.5], [-depth * 0.6, depth * 0.6]);
  const rotateY = useTransform(mx, [-0.5, 0.5], [rotate.y - 10, rotate.y + 10]);
  return (
    <motion.div className={`pointer-events-none absolute hidden xl:block ${className}`} style={{ x, y }} aria-hidden="true">
      <motion.div
        initial={{ opacity: 0, scale: 0.8, rotateY: rotate.y * 2 }}
        animate={{ opacity: 1, scale: 1, rotateY: rotate.y }}
        transition={{ duration: 1.2, ease: EASE_OUT, delay }}
        style={{ transformPerspective: 900 }}
      >
        <motion.div
          style={{ rotateY, rotateZ: rotate.z, transformPerspective: 900 }}
          animate={{ y: [0, -14, 0] }}
          transition={{ duration: 6 + delay * 2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <PhoneMockup slide={SLIDES[slideIndex]} className="h-[230px] w-[112px]" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** Small hearts and sparkles that rise and fade, scattered across a section. */
const PARTICLES = [
  { left: '6%', top: '70%', d: 0, s: 10, heart: true },
  { left: '14%', top: '30%', d: 1.4, s: 6, heart: false },
  { left: '24%', top: '82%', d: 2.6, s: 8, heart: false },
  { left: '38%', top: '18%', d: 0.8, s: 6, heart: false },
  { left: '52%', top: '88%', d: 3.2, s: 9, heart: true },
  { left: '64%', top: '24%', d: 2.0, s: 6, heart: false },
  { left: '76%', top: '76%', d: 0.4, s: 8, heart: false },
  { left: '88%', top: '36%', d: 1.8, s: 11, heart: true },
  { left: '94%', top: '64%', d: 2.9, s: 6, heart: false },
];

export function Particles() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          className="absolute text-brand"
          style={{ left: p.left, top: p.top }}
          animate={{ y: [0, -60], opacity: [0, 0.5, 0], rotate: [0, 25] }}
          transition={{ duration: 6, delay: p.d, repeat: Infinity, ease: 'easeOut' }}
        >
          {p.heart ? (
            <svg width={p.s} height={p.s} viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21Z" /></svg>
          ) : (
            <svg width={p.s} height={p.s} viewBox="0 0 24 24" fill="currentColor"><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6Z" /></svg>
          )}
        </motion.span>
      ))}
    </div>
  );
}

/** Endless sliding ribbon of words. */
export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="relative -mx-4 -rotate-[1.5deg] overflow-hidden bg-brand py-4 text-on-brand shadow-lift">
      <motion.div
        className="flex w-max gap-10 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      >
        {row.map((t, i) => (
          <span key={i} className="flex items-center gap-10 text-sm font-semibold uppercase tracking-[0.2em]">
            {t}
            <span aria-hidden="true" className="opacity-60">✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ----------------------------- 3D carousel ----------------------------- */

const STEP = 360 / SLIDES.length;

function useRadius() {
  const [radius, setRadius] = useState(300);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 768px)');
    const update = () => setRadius(mq.matches ? 300 : 170);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return radius;
}

function RingItem({ index, rot, radius, onSelect }: { index: number; rot: MotionValue<number>; radius: number; onSelect: (i: number) => void }) {
  const angle = index * STEP;
  const facing = useTransform(rot, (r) => (Math.cos(((angle + r) * Math.PI) / 180) + 1) / 2); // 1 = front, 0 = back
  const opacity = useTransform(facing, [0, 1], [0.25, 1]);
  const scale = useTransform(facing, [0, 1], [0.85, 1]);
  const slide = SLIDES[index];
  return (
    <div
      className="absolute left-1/2 top-1/2 -ml-[66px] -mt-[135px] h-[270px] w-[132px] md:-ml-[75px] md:-mt-[150px] md:h-[300px] md:w-[150px]"
      style={{ transform: `rotateY(${angle}deg) translateZ(${radius}px)`, transformStyle: 'preserve-3d' }}
    >
      <motion.button
        type="button"
        onClick={() => onSelect(index)}
        aria-label={`Show ${slide.label}`}
        className="h-full w-full cursor-pointer rounded-[22px] focus-visible:outline-offset-4"
        style={{ opacity, scale }}
        whileHover={{ y: -8 }}
      >
        <PhoneMockup slide={slide} className="h-full w-full" />
      </motion.button>
    </div>
  );
}

/**
 * The five invitation websites on a slowly spinning 3D ring.
 * Drag to spin, click a phone (or a tab) to bring it to the front.
 */
export function TemplateCarousel3D({ onActiveChange }: { onActiveChange: (i: number) => void }) {
  const reduced = useReducedMotion();
  const radius = useRadius();
  const rot = useMotionValue(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const holdUntil = useRef(0);
  const active = useRef(0);

  useAnimationFrame((_, delta) => {
    if (reduced || hovered || dragging || performance.now() < holdUntil.current) return;
    rot.set(rot.get() - delta * 0.012); // ~12° per second
  });

  useMotionValueEvent(rot, 'change', (r) => {
    const idx = ((Math.round(-r / STEP) % SLIDES.length) + SLIDES.length) % SLIDES.length;
    if (idx !== active.current) {
      active.current = idx;
      onActiveChange(idx);
    }
  });

  const select = (i: number) => {
    const base = rot.get();
    let target = -i * STEP;
    target += 360 * Math.round((base - target) / 360);
    holdUntil.current = performance.now() + 5000;
    animate(rot, target, { duration: 0.9, ease: EASE_OUT });
  };

  return (
    <div className="flex flex-col items-center">
      <motion.div
        className="relative h-[340px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing md:h-[400px]"
        style={{ perspective: 1200 }}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        onPanStart={() => setDragging(true)}
        onPan={(_, info) => rot.set(rot.get() + info.delta.x * 0.35)}
        onPanEnd={() => {
          setDragging(false);
          select(active.current);
        }}
      >
        <motion.div className="absolute inset-0" style={{ transformStyle: 'preserve-3d', z: -radius, rotateY: rot }}>
          {SLIDES.map((s, i) => (
            <RingItem key={s.key} index={i} rot={rot} radius={radius} onSelect={select} />
          ))}
        </motion.div>
        {/* soft floor shadow */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 h-8 w-2/3 -translate-x-1/2 rounded-[50%] bg-black/20 blur-2xl" aria-hidden="true" />
      </motion.div>
      <TemplateTabs onSelect={select} rot={rot} />
    </div>
  );
}

function TemplateTabs({ onSelect, rot }: { onSelect: (i: number) => void; rot: MotionValue<number> }) {
  const [active, setActive] = useState(0);
  useMotionValueEvent(rot, 'change', (r) => {
    const idx = ((Math.round(-r / STEP) % SLIDES.length) + SLIDES.length) % SLIDES.length;
    setActive((a) => (a === idx ? a : idx));
  });
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Invitation types">
      {SLIDES.map((s, i) => (
        <button
          key={s.key}
          type="button"
          role="tab"
          aria-selected={i === active}
          onClick={() => onSelect(i)}
          className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors ${i === active ? 'text-on-brand' : 'text-cocoa-light hover:bg-beige/60'}`}
        >
          {i === active && <motion.span layoutId="tpl-tab" className="absolute inset-0 rounded-full bg-brand" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="relative">{s.short}</span>
        </button>
      ))}
    </div>
  );
}
