/**
 * Motion helpers of the Muslim Engagement design, ported from the original preview:
 * scroll reveals, countdown, pointer/gyro parallax, 3D tilt cards and the jasmine
 * sprinkle burst.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type React from 'react';

/** Adds `.in` to `.reveal` / `.roll-host` elements (and their `.roll` / `.unroll` children) as they scroll into view. */
export function useReveal<T extends HTMLElement>(deps: unknown[] = []) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = root.querySelectorAll('.reveal:not(.in), .roll-host:not(.in)');
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => { el.classList.add('in'); el.querySelectorAll('.roll, .unroll').forEach((c) => c.classList.add('in')); });
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          entry.target.querySelectorAll('.roll, .unroll').forEach((c) => c.classList.add('in'));
          io.unobserve(entry.target);
        }),
      { threshold: 0.1 },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

export function useCountdown(target: Date | null) {
  const t = target ? target.getTime() : 0;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, t - now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    done: left === 0,
    days: pad(Math.floor(left / 864e5)),
    hours: pad(Math.floor((left / 36e5) % 24)),
    mins: pad(Math.floor((left / 6e4) % 60)),
    secs: pad(Math.floor((left / 1e3) % 60)),
  };
}

/** Sets --px / --py (pointer or device tilt) and --sy (scroll progress) on the hero for its 3D layers. */
export function useParallax<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
    const onPointer = (e: PointerEvent) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 25));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    };
    const tick = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
      el.style.setProperty('--sy', Math.max(0, Math.min(1, -r.top / Math.max(1, r.height))).toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', onPointer);
    addEventListener('deviceorientation', onTilt);
    tick();
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('pointermove', onPointer);
      removeEventListener('deviceorientation', onTilt);
    };
  }, []);
  return ref;
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A little burst of jasmine buds and leaves at (x, y) — on taps and accepted RSVPs. */
export function sprinkle(x: number, y: number, count = 14) {
  if (reduced()) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    const leaf = i % 3 === 0;
    const size = leaf ? 10 : 7 + Math.random() * 5;
    const angle = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 90;
    Object.assign(el.style, {
      position: 'fixed', left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${leaf ? size : size * 1.4}px`, zIndex: '60', pointerEvents: 'none',
      borderRadius: leaf ? '50%' : '50% 50% 50% 0',
      background: leaf ? 'radial-gradient(circle,#a9c08c,#5f7a4c)' : 'radial-gradient(circle at 30% 30%,#ffffff,#f2e6cf)',
      boxShadow: '0 1px 4px rgba(120,90,40,.35)', transform: 'translate(-50%,-50%)',
      transition: 'transform .9s cubic-bezier(.15,.7,.3,1), opacity .9s ease',
    });
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = `translate(calc(-50% + ${Math.cos(angle) * dist}px), calc(-50% + ${Math.sin(angle) * dist + 30}px)) rotate(${Math.random() * 540}deg)`;
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 1000);
  }
}

/** Card that tilts towards the pointer (mouse) or finger, with an optional light glare. */
export function Tilt({ children, max = 12, className = '', glare = true, style, idle = true, tap = true }: {
  children: ReactNode; max?: number; className?: string; glare?: boolean; style?: CSSProperties;
  /** Sway gently on its own when nobody is touching it. */
  idle?: boolean;
  /** Bounce and sprinkle jasmine when tapped. */
  tap?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // each card sways out of step with its neighbours
  const [idleDelay] = useState(() => `${-(Math.random() * 7).toFixed(2)}s`);
  const move = (cx: number, cy: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (cx - r.left) / r.width;
    const py = (cy - r.top) / r.height;
    el.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
    el.style.setProperty('--go', '1');
    el.classList.add('is-active');
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--go', '0');
    el.classList.remove('is-active');
  };
  const bounce = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!tap || !el) return;
    el.classList.remove('tilt-tap');
    void el.offsetWidth; // restart the animation
    el.classList.add('tilt-tap');
    if (!(e.target as HTMLElement).closest('input, textarea, select')) sprinkle(e.clientX, e.clientY, 8);
  };
  return (
    <div className={`tilt-wrap ${className}`} style={style}>
      <div
        ref={ref}
        className={`tilt ${idle ? 'tilt-idle' : ''}`}
        style={{ '--idle-delay': idleDelay } as CSSProperties}
        onPointerMove={(e) => e.pointerType === 'mouse' && move(e.clientX, e.clientY)}
        onPointerLeave={reset}
        onTouchMove={(e) => move(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={reset}
        onClick={bounce}
        onAnimationEnd={(e) => e.animationName === 'me-card-tap' && ref.current?.classList.remove('tilt-tap')}
      >
        {children}
        {glare && <span className="tilt-glare" aria-hidden="true" />}
      </div>
    </div>
  );
}

/** Thin gold reading-progress bar across the top of the column. */
export function ScrollProgress({ scrollRoot, embedded }: { scrollRoot: RefObject<HTMLDivElement | null>; embedded: boolean }) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = embedded ? scrollRoot.current : null;
    const update = () =>
      setP(el ? el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight) : scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));
    update();
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener('scroll', update, { passive: true });
    return () => target.removeEventListener('scroll', update);
  }, [embedded, scrollRoot]);
  return (
    <div className={`${embedded ? 'absolute' : 'fixed'} inset-x-0 top-0 z-40 mx-auto h-[3px] max-w-[440px]`} aria-hidden="true">
      <div className="h-full origin-left" style={{ transform: `scaleX(${p})`, background: 'linear-gradient(90deg,#9a7425,#fbecc0,#c9a24a)', boxShadow: '0 0 8px #f3d98a' }} />
    </div>
  );
}

/** Number that flips in whenever its value changes. */
export const FlipNumber = ({ value }: { value: string }) => <span key={value} className="flip-in inline-block">{value}</span>;

/** Height of an element (the preview frame), tracked with ResizeObserver. */
export function useHeight(ref: RefObject<HTMLElement | null>, enabled: boolean) {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    setH(el.clientHeight);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setH(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, enabled]);
  return h;
}
