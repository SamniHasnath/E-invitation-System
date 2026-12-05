/** Motion helpers of the Nikkah Bloom design: reveals, parallax, 3D tilt, petal bursts, countdown. */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

/** Adds `.in` to every `.nb-reveal` inside the returned ref as it scrolls into view. */
export function useReveal<T extends HTMLElement>(deps: unknown[]) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = root.querySelectorAll('.nb-reveal:not(.in)');
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.12 },
    );
    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** Sets --px / --py (pointer or device tilt, -1…1) and --sy (scroll offset in px) for parallax layers. */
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
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', x.toFixed(3));
      el.style.setProperty('--py', y.toFixed(3));
      el.style.setProperty('--sy', Math.max(0, -r.top).toFixed(1));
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
  }, [enabled]);
  return ref;
}

/** A card that leans towards the pointer / finger in 3D, with a moving light glare. */
export function Tilt({ children, max = 9, className = '', style, glare = true }: { children: ReactNode; max?: number; className?: string; style?: CSSProperties; glare?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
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
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.style.setProperty('--go', '0');
  };
  return (
    <div className={`nb-stage ${className}`} style={style}>
      <div
        ref={ref}
        className="nb-card-3d relative"
        onPointerMove={(e) => e.pointerType === 'mouse' && move(e.clientX, e.clientY)}
        onPointerLeave={reset}
        onTouchMove={(e) => move(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={reset}
      >
        {children}
        {glare && <span className="nb-glare" aria-hidden="true" />}
      </div>
    </div>
  );
}

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A burst of rose petals from a point on screen (taps, accepted RSVPs). */
export function petalBurst(x: number, y: number, count = 14, rose = '#c46f7f') {
  if (reducedMotion()) return;
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    const size = 8 + Math.random() * 8;
    const a = Math.random() * Math.PI * 2;
    const d = 50 + Math.random() * 110;
    Object.assign(el.style, {
      position: 'fixed', left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size * 1.2}px`, zIndex: '80', pointerEvents: 'none',
      borderRadius: '80% 0 80% 0', background: `radial-gradient(circle at 30% 30%, #fff3f1, ${rose})`, opacity: '0.95',
      boxShadow: '0 1px 3px rgba(120,50,60,.25)', transform: 'translate(-50%,-50%)',
      transition: 'transform 1.1s cubic-bezier(.15,.7,.3,1), opacity 1.1s ease',
    });
    document.body.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transform = `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 50}px)) rotate(${Math.random() * 600}deg)`;
      el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 1200);
  }
}

/** CSS petals drifting down over a section (cheap, in front of everything). */
export function FallingPetals({ n = 14, seed = 1 }: { n?: number; seed?: number }) {
  const petals = useMemo(
    () => Array.from({ length: n }, (_, i) => {
      const k = i * 7 + seed * 13;
      return {
        left: (k * 37) % 100, size: 9 + (k % 4) * 3, dur: 12 + (k % 9), delay: -((k * 1.7) % 18),
        dx: ((k % 5) - 2) * 40, rx: 300 + (k % 3) * 180, ry: 200 + (k % 4) * 90,
      };
    }),
    [n, seed],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden [perspective:700px]" aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className="nb-petal"
          style={{
            left: `${p.left}%`, width: p.size, height: p.size * 1.15, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`,
            '--dx': `${p.dx}px`, '--rx': `${p.rx}deg`, '--ry': `${p.ry}deg`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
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
    done: left === 0,
    parts: [
      ['Days', pad(Math.floor(left / 864e5))],
      ['Hours', pad(Math.floor((left / 36e5) % 24))],
      ['Minutes', pad(Math.floor((left / 6e4) % 60))],
      ['Seconds', pad(Math.floor((left / 1e3) % 60))],
    ] as [string, string][],
  };
}

/** Height of the preview frame (embedded mode). */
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
