import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

export interface NikahCtx {
  /** The element that scrolls (preview frame); null on the public page (window scroll). */
  scrollRoot: RefObject<HTMLDivElement | null> | null;
  /** Root element overlays (lightbox) are portalled into. */
  overlayRoot: RefObject<HTMLDivElement | null>;
  embedded: boolean;
  /** Reduced motion, or the template's animation level is "none". */
  calm: boolean;
  /** Effects3d switched on in the template theme. */
  tilt: boolean;
  scrollTo: (id: string) => void;
}

export const NikahContext = createContext<NikahCtx | null>(null);
export const useNikah = () => {
  const ctx = useContext(NikahContext);
  if (!ctx) throw new Error('useNikah must be used inside <NikahSite>');
  return ctx;
};

type RevealVariant = 'up' | 'left' | 'right' | 'zoom' | 'flip';

/** Fades content in when it scrolls into view (inside the preview frame or the window). */
export function Reveal({ children, delay = 0, className = '', variant = 'up' }: { children: ReactNode; delay?: number; className?: string; variant?: RevealVariant }) {
  const { scrollRoot, calm } = useNikah();
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(calm);
  useEffect(() => {
    const el = ref.current;
    if (!el || shown) return;
    if (typeof IntersectionObserver === 'undefined') { setShown(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setShown(true); io.disconnect(); }
    }, { root: scrollRoot?.current ?? null, threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [scrollRoot, shown]);
  return (
    <div ref={ref} className={`nk-reveal nk-reveal-${variant} ${shown ? 'is-in' : ''} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** Card that tilts in 3D towards the pointer; children can use .nk-depth-1/2 to float above it. */
export function Tilt({ children, className = '', max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const { tilt, calm } = useNikah();
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>({});
  const fine = tilt && !calm && typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover)').matches;

  const move = (e: React.PointerEvent) => {
    if (!fine || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setStyle({
      transform: `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateZ(0)`,
      '--glare-x': `${(x + 0.5) * 100}%`,
      '--glare-y': `${(y + 0.5) * 100}%`,
    } as CSSProperties);
  };

  return (
    <div ref={ref} className={`nk-tilt ${className}`} style={style} onPointerMove={move} onPointerLeave={() => setStyle({})}>
      {children}
      {fine && <span className="nk-tilt-glare" aria-hidden="true" />}
    </div>
  );
}

/** Twinkling gold sparkles scattered over a dark section. */
export function Sparkles({ count = 24 }: { count?: number }) {
  const { calm } = useNikah();
  const dots = useMemo(() => Array.from({ length: count }, (_, i) => ({
    left: `${(i * 37.3) % 100}%`,
    top: `${(i * 61.7) % 100}%`,
    size: 2 + ((i * 7) % 4),
    delay: `${((i * 0.73) % 5).toFixed(2)}s`,
    dur: `${3 + ((i * 1.3) % 4)}s`,
  })), [count]);
  if (calm) return null;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {dots.map((d, i) => (
        <span key={i} className="nk-sparkle" style={{ left: d.left, top: d.top, width: d.size, height: d.size, animationDelay: d.delay, animationDuration: d.dur }} />
      ))}
    </div>
  );
}

/** One-shot burst of gold stars and petals. Re-fires whenever `fire` changes to a new truthy value. */
export function Celebrate({ fire }: { fire: unknown }) {
  const { calm } = useNikah();
  const [key, setKey] = useState(0);
  useEffect(() => { if (fire && !calm) setKey((k) => k + 1); }, [fire, calm]);
  const pieces = useMemo(() => Array.from({ length: 36 }, (_, i) => {
    const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 120 + ((i * 53) % 160);
    return {
      x: `${Math.cos(angle) * dist}px`,
      y: `${Math.sin(angle) * dist - 60}px`,
      r: `${(i * 47) % 360}deg`,
      delay: `${(i % 6) * 30}ms`,
      star: i % 3 === 0,
      color: ['var(--nk-gold)', 'var(--nk-gold-light)', '#f5dc8e', '#ffffff'][i % 4],
    };
  }), []);
  if (!key) return null;
  return (
    <div key={key} className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" aria-hidden="true">
      {pieces.map((p, i) => (
        <span key={i} className={`nk-burst ${p.star ? 'nk-burst-star' : 'nk-burst-petal'}`}
          style={{ '--x': p.x, '--y': p.y, '--r': p.r, animationDelay: p.delay, background: p.color } as CSSProperties} />
      ))}
    </div>
  );
}

function diff(target: number) {
  const ms = Math.max(0, target - Date.now());
  return {
    days: Math.floor(ms / 86400000),
    hours: Math.floor((ms / 3600000) % 24),
    minutes: Math.floor((ms / 60000) % 60),
    seconds: Math.floor((ms / 1000) % 60),
    done: ms === 0,
  };
}

export function Countdown({ date }: { date: string }) {
  const target = new Date(date).getTime();
  const [t, setT] = useState(() => diff(target));
  useEffect(() => {
    const id = setInterval(() => setT(diff(target)), 1000);
    return () => clearInterval(id);
  }, [target]);

  if (Number.isNaN(target)) return null;
  if (t.done) return <p className="nk-display text-2xl text-(--nk-gold-light)">Alhamdulillah – the day is here!</p>;

  const cells: [number, string][] = [[t.days, 'Days'], [t.hours, 'Hours'], [t.minutes, 'Minutes'], [t.seconds, 'Seconds']];
  return (
    <div className="grid grid-cols-4 gap-2 @xl:gap-4" role="timer" aria-label="Countdown to the Nikah">
      {cells.map(([n, label]) => (
        <div key={label} className="nk-count rounded-xl border border-(--nk-gold)/40 bg-(--nk-deep)/40 px-2 py-3 text-center @xl:px-5">
          <div className="nk-display text-3xl font-semibold text-(--nk-gold-light) tabular-nums @xl:text-4xl">
            <span key={n} className="nk-flip">{String(n).padStart(2, '0')}</span>
          </div>
          <div className="text-xs tracking-wide text-(--nk-ivory)/70 @xl:text-sm">{label}</div>
        </div>
      ))}
    </div>
  );
}
