/** Motion helpers for the Thirumanam design: reveal, parallax, tilt, petals, countdown, flip digits. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

export function useReveal<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = root.querySelectorAll('.tm-reveal:not(.in)');
    if (typeof IntersectionObserver === 'undefined') { targets.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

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

/** Sets --px / --py (-1..1) on the element from the pointer or the phone's tilt, eased. */
export function useParallax<T extends HTMLElement>(enabled: boolean) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
    const onPointer = (e: PointerEvent) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 25));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
    };
    const tick = () => {
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    addEventListener('pointermove', onPointer);
    addEventListener('deviceorientation', onTilt);
    tick();
    return () => { cancelAnimationFrame(frame); removeEventListener('pointermove', onPointer); removeEventListener('deviceorientation', onTilt); };
  }, [enabled]);
  return ref;
}

export function Tilt({ children, className = '', max = 10, style }: { children: ReactNode; className?: string; max?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return;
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
    <div className={`tm-tilt-wrap ${className}`} style={style}>
      <div ref={ref} className="tm-tilt" onPointerMove={(e) => move(e.clientX, e.clientY)} onPointerLeave={leave} onPointerCancel={leave}>
        {children}
        <span className="tm-glare" aria-hidden="true" />
      </div>
    </div>
  );
}

/** A shower of marigold and jasmine petals from a point (tap feedback, RSVP celebration). */
export function petalBurst(x: number, y: number, count = 26) {
  if (typeof document === 'undefined') return;
  const layer = document.createElement('div');
  layer.className = 'tm-burst-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);
  const colors = ['#f29d1e', '#f7b733', '#ffffff', '#e8562a', '#fff6d8'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    const a = Math.random() * Math.PI * 2, dist = 60 + Math.random() * 180;
    p.className = 'tm-burst';
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', `${Math.cos(a) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(a) * dist * 0.6 - 60}px`);
    p.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
    p.style.animationDuration = `${1.4 + Math.random()}s`;
    layer.appendChild(p);
  }
  setTimeout(() => layer.remove(), 2800);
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

/** Split-flap tile: the top half folds down to show the new value. */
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
    <div className="tm-flip-wrap">
      <div className="tm-flip" aria-hidden="true">
        <span className="tm-flip-half tm-flip-top"><span>{shown}</span></span>
        <span className="tm-flip-half tm-flip-bottom"><span>{prev}</span></span>
        {prev !== shown && (
          <>
            <span key={`f-${shown}`} className="tm-flip-half tm-flip-top tm-flip-fold"><span>{prev}</span></span>
            <span key={`u-${shown}`} className="tm-flip-half tm-flip-bottom tm-flip-unfold"><span>{shown}</span></span>
          </>
        )}
      </div>
      <span className="sr-only">{value} {label}</span>
      <span className="tm-flip-label" aria-hidden="true">{label}</span>
    </div>
  );
}
