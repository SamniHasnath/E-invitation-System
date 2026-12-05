/** Motion helpers for the Birthday Bash design: reveal, tilt, confetti, countdown, flip digits. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

/** Adds `.in` to `.bb-reveal` children as they scroll into view. */
export function useReveal<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = root.querySelectorAll('.bb-reveal:not(.in)');
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }),
      { threshold: 0.12 },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Height of the preview frame (embedded mode), so the hero fills it. */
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

/** Pointer tilt in 3D via CSS variables (no re-render), with a glare and a lift while active. */
export function Tilt({ children, className = '', max = 10, style, disabled = false }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties; disabled?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (x: number, y: number) => {
    const el = ref.current;
    if (!el || disabled) return;
    const r = el.getBoundingClientRect();
    const px = (x - r.left) / r.width, py = (y - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - py) * max}deg`);
    el.style.setProperty('--ry', `${(px - 0.5) * max}deg`);
    el.style.setProperty('--gx', `${px * 100}%`);
    el.style.setProperty('--gy', `${py * 100}%`);
    el.classList.add('is-on');
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.classList.remove('is-on');
  };
  return (
    <div className={`bb-tilt-wrap ${className}`} style={style}>
      <div
        ref={ref}
        className="bb-tilt"
        onPointerMove={(e) => move(e.clientX, e.clientY)}
        onPointerLeave={leave}
        onPointerCancel={leave}
      >
        {children}
        {!disabled && <span className="bb-glare" aria-hidden="true" />}
      </div>
    </div>
  );
}

const CONFETTI_SHAPES = ['50%', '2px', '0'];

/** A burst of confetti from a point on screen. DOM only, removed after it falls. */
export function confettiBurst(x: number, y: number, colors: string[], count = 70, spread = 1) {
  if (typeof document === 'undefined') return;
  const layer = document.createElement('div');
  layer.className = 'bb-confetti-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const angle = Math.random() * Math.PI * 2;
    const dist = (90 + Math.random() * 260) * spread;
    const size = 6 + Math.random() * 7;
    p.className = 'bb-confetti';
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.width = `${size}px`;
    p.style.height = `${size * (0.4 + Math.random() * 0.8)}px`;
    p.style.background = colors[i % colors.length];
    p.style.borderRadius = CONFETTI_SHAPES[i % CONFETTI_SHAPES.length];
    p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(angle) * dist * 0.7 - 120}px`);
    p.style.setProperty('--rot', `${Math.random() * 900 - 450}deg`);
    p.style.animationDelay = `${Math.random() * 0.12}s`;
    p.style.animationDuration = `${1.6 + Math.random() * 1.2}s`;
    layer.appendChild(p);
  }
  setTimeout(() => layer.remove(), 3400);
}

export function useCountdown(target: Date | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, (target?.getTime() ?? 0) - now);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    done: !!target && left === 0,
    parts: [
      ['Days', pad(Math.floor(left / 864e5))],
      ['Hours', pad(Math.floor((left / 36e5) % 24))],
      ['Minutes', pad(Math.floor((left / 6e4) % 60))],
      ['Seconds', pad(Math.floor((left / 1e3) % 60))],
    ] as [string, string][],
  };
}

/**
 * A split-flap tile: the top half folds down to reveal the new value.
 * Keyed by value so each change replays the flip.
 */
export function FlipTile({ value, label }: { value: string; label: string }) {
  const [prev, setPrev] = useState(value);
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (value === shown) return;
    setPrev(shown);
    setShown(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className="bb-flip-wrap">
      <div className="bb-flip" aria-hidden="true">
        <span className="bb-flip-half bb-flip-top"><span>{shown}</span></span>
        <span className="bb-flip-half bb-flip-bottom"><span>{prev === shown ? shown : prev}</span></span>
        {prev !== shown && (
          <>
            <span key={`f-${shown}`} className="bb-flip-half bb-flip-top bb-flip-fold"><span>{prev}</span></span>
            <span key={`u-${shown}`} className="bb-flip-half bb-flip-bottom bb-flip-unfold"><span>{shown}</span></span>
          </>
        )}
      </div>
      <span className="sr-only">{value} {label}</span>
      <span className="bb-flip-label" aria-hidden="true">{label}</span>
    </div>
  );
}
