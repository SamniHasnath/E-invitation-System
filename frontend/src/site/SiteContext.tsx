import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from 'react';
import type React from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import type { RsvpInput, SitePayload, SiteTheme } from './types';

export interface SiteCtx {
  payload: SitePayload;
  theme: SiteTheme;
  values: Record<string, unknown>;
  /** The element that scrolls (the preview frame) — null on the full public page (window scroll). */
  scrollRoot: RefObject<HTMLDivElement | null> | null;
  reduceMotion: boolean;
  /** Live sites submit RSVPs through this; previews leave it undefined (nothing is saved). */
  onRsvp?: (input: RsvpInput) => Promise<void>;
  /** False while the opening animation still covers the site — entrance effects wait for it. */
  ready?: boolean;
}

export const SiteContext = createContext<SiteCtx | null>(null);
export const useSite = () => {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside <SiteRenderer>');
  return ctx;
};

const VARIANTS: Record<string, Variants> = {
  fade: { hidden: { opacity: 0 }, show: { opacity: 1 } },
  rise: { hidden: { opacity: 0, y: 36 }, show: { opacity: 1, y: 0 } },
  zoom: { hidden: { opacity: 0, scale: 0.94 }, show: { opacity: 1, scale: 1 } },
  slide: { hidden: { opacity: 0, x: -40 }, show: { opacity: 1, x: 0 } },
};

/** Scroll-reveal wrapper honouring the template's animation level and reduced-motion. */
export function Reveal({ children, kind = 'rise', delay = 0, className, as = 'div' }: { children: ReactNode; kind?: string; delay?: number; className?: string; as?: 'div' | 'li' }) {
  const { theme, scrollRoot, reduceMotion } = useSite();
  if (theme.animation === 'none' || kind === 'none' || reduceMotion) {
    const Tag = as;
    return <Tag className={className}>{children}</Tag>;
  }
  const variants = VARIANTS[kind] ?? VARIANTS.rise;
  const duration = theme.animation === 'rich' ? 0.9 : 0.6;
  const Comp = as === 'li' ? motion.li : motion.div;
  return (
    <Comp
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.2, root: scrollRoot ?? undefined }}
      variants={variants}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}

/** A small burst of accent-coloured sparkles at (x, y) — on card taps. */
function sparkleAt(x: number, y: number, colors: string[]) {
  for (let i = 0; i < 10; i++) {
    const el = document.createElement('span');
    const a = (i / 10) * Math.PI * 2 + Math.random() * 0.5;
    const d = 30 + Math.random() * 50;
    const size = 4 + Math.random() * 5;
    Object.assign(el.style, {
      position: 'fixed', left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`, borderRadius: i % 3 ? '50%' : '2px',
      background: colors[i % colors.length], pointerEvents: 'none', zIndex: '70', transform: 'translate(-50%, -50%)',
    });
    document.body.appendChild(el);
    el.animate(
      [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.3) rotate(${Math.random() * 360}deg)`, opacity: 0 }],
      { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.2,1)' },
    ).onfinish = () => el.remove();
  }
}

/**
 * Interactive 3D card (when the template enables 3D effects): tilts toward the mouse or
 * finger, lifts off the page with a soft shine, sways gently when idle and bounces with a
 * sparkle when tapped. Updates CSS variables directly — no re-render per move.
 * Children marked .s-pop float above the card.
 */
export function Tilt({ children, className, max = 12, style, idle = true, tap = true, glare = true }: {
  children: ReactNode; className?: string; max?: number; style?: React.CSSProperties; idle?: boolean; tap?: boolean; glare?: boolean;
}) {
  const { theme, reduceMotion } = useSite();
  const ref = useRef<HTMLDivElement>(null);
  const [delay] = useState(() => `${-(Math.random() * 8).toFixed(2)}s`);
  if (!theme.effects3d || reduceMotion) return <div className={className} style={style}>{children}</div>;
  const move = (cx: number, cy: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (cx - r.left) / r.width;
    const py = (cy - r.top) / r.height;
    el.style.setProperty('--rx', `${((0.5 - py) * max * 2).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${((px - 0.5) * max * 2).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    el.classList.add('is-active');
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.classList.remove('is-active');
  };
  const bounce = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!tap || !el || theme.animation === 'none') return;
    el.classList.remove('s-tap');
    void el.offsetWidth;
    el.classList.add('s-tap');
    if (!(e.target as HTMLElement).closest('input, textarea, select, a')) sparkleAt(e.clientX, e.clientY, [theme.accent, theme.primary, '#ffd86b']);
  };
  return (
    <div style={style} className={`s-tilt-wrap ${className ?? ''}`}>
      <div
        ref={ref}
        className={`s-tilt ${idle && theme.animation !== 'none' ? 's-tilt-idle' : ''}`}
        style={{ '--idle-delay': delay } as React.CSSProperties}
        onPointerMove={(e) => e.pointerType === 'mouse' && move(e.clientX, e.clientY)}
        onPointerLeave={reset}
        onTouchMove={(e) => move(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={reset}
        onClick={bounce}
        onAnimationEnd={(e) => e.animationName === 's-tap' && ref.current?.classList.remove('s-tap')}
      >
        {children}
        {glare && <span className="s-tilt-glare" aria-hidden="true" />}
      </div>
    </div>
  );
}

export const useReduced = () => !!useReducedMotion();
