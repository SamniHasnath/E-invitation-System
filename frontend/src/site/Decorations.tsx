import { useMemo, type CSSProperties } from 'react';
import type { SiteTheme } from './types';
import { alpha } from './theme';

// ------------------------------------------------------------------ ornaments

function Bloom({ theme, size = 170, style }: { theme: SiteTheme; size?: number; style: CSSProperties }) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <svg viewBox="0 0 140 140" width={size} style={{ position: 'absolute', ...style }} aria-hidden="true">
      {[[-34, 18, 30], [26, -30, -40], [30, 30, 60]].map(([lx, ly, r], i) => (
        <ellipse key={i} cx={70 + lx} cy={70 + ly} rx="28" ry="9" fill={alpha(theme.primary, 0.22)} transform={`rotate(${r} ${70 + lx} ${70 + ly})`} />
      ))}
      <g transform="translate(70 70)">
        {petals.map((p) => <ellipse key={p} cx="0" cy="-18" rx="13" ry="20" fill={alpha(theme.accent, 0.55)} transform={`rotate(${p})`} />)}
        <circle r="8" fill={theme.accent} />
      </g>
      <g transform="translate(104 100) scale(0.55)">
        {petals.map((p) => <ellipse key={p} cx="0" cy="-18" rx="13" ry="20" fill={alpha(theme.accent, 0.4)} transform={`rotate(${p + 36})`} />)}
        <circle r="7" fill={alpha(theme.accent, 0.9)} />
      </g>
      <g transform="translate(34 104) scale(0.4)">
        {petals.map((p) => <ellipse key={p} cx="0" cy="-18" rx="13" ry="20" fill={alpha(theme.primary, 0.25)} transform={`rotate(${p + 18})`} />)}
      </g>
    </svg>
  );
}

function Flourish({ color, style }: { color: string; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 120 120" width="110" style={{ position: 'absolute', ...style }} aria-hidden="true" fill="none" stroke={color} strokeWidth="1.2">
      <path d="M8 8 H70 M8 8 V70" />
      <path d="M16 16 H54 M16 16 V54" opacity="0.6" />
      <path d="M8 8 C 40 14, 52 30, 46 46 C 42 56, 30 54, 30 46 C 30 38, 42 36, 46 44" />
      <path d="M8 8 C 14 40, 30 52, 46 46" />
      <circle cx="8" cy="8" r="3" fill={color} />
      <circle cx="70" cy="8" r="2" fill={color} />
      <circle cx="8" cy="70" r="2" fill={color} />
    </svg>
  );
}

function Vine({ color, style }: { color: string; style: CSSProperties }) {
  return (
    <svg viewBox="0 0 160 160" width="150" style={{ position: 'absolute', ...style }} aria-hidden="true">
      <path d="M0 150 C 40 120, 60 90, 70 40 C 74 20, 90 6, 120 0" fill="none" stroke={color} strokeWidth="1.4" />
      {[[20, 132, -30], [44, 108, 20], [60, 76, -40], [68, 50, 30], [86, 18, -20], [106, 6, 40]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="11" ry="5" fill={color} opacity={0.55} transform={`rotate(${r} ${x} ${y})`} />
      ))}
    </svg>
  );
}

/** Static decoration framing the hero. */
export function HeroDecor({ theme }: { theme: SiteTheme }) {
  const a = theme.accent;
  switch (theme.decoration) {
    case 'florals':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <Bloom theme={theme} size={230} style={{ top: -60, left: -60 }} />
          <Bloom theme={theme} size={230} style={{ bottom: -60, right: -60, transform: 'rotate(180deg)' }} />
          <Bloom theme={theme} size={120} style={{ top: 40, right: -30, transform: 'rotate(90deg)', opacity: 0.7 }} />
        </div>
      );
    case 'gold-frame':
      return (
        <div className="pointer-events-none absolute inset-4 @2xl:inset-8" aria-hidden="true" style={{ border: `1px solid ${alpha(a, 0.55)}` }}>
          <div className="absolute inset-2" style={{ border: `1px solid ${alpha(a, 0.25)}` }} />
          <Flourish color={a} style={{ top: -6, left: -6 }} />
          <Flourish color={a} style={{ top: -6, right: -6, transform: 'scaleX(-1)' }} />
          <Flourish color={a} style={{ bottom: -6, left: -6, transform: 'scaleY(-1)' }} />
          <Flourish color={a} style={{ bottom: -6, right: -6, transform: 'scale(-1)' }} />
        </div>
      );
    case 'leaves':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <Vine color={a} style={{ bottom: 0, left: 0 }} />
          <Vine color={a} style={{ top: 0, right: 0, transform: 'rotate(180deg)' }} />
        </div>
      );
    case 'geometric':
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full" style={{ border: `1px solid ${alpha(a, 0.5)}` }} />
          <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full" style={{ background: alpha(a, 0.12) }} />
          <div className="absolute -bottom-16 -left-16 h-64 w-64 rotate-45" style={{ border: `1px solid ${alpha(theme.primary, 0.18)}` }} />
          <div className="absolute bottom-16 left-[12%] h-3 w-3 rounded-full" style={{ background: a }} />
          <div className="absolute right-[18%] top-[30%] h-px w-32" style={{ background: alpha(a, 0.6) }} />
        </div>
      );
    case 'waves':
      return (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 overflow-hidden" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <svg key={i} viewBox="0 0 1200 120" preserveAspectRatio="none" className="absolute bottom-0 h-full" style={{ width: '200%', animation: `s-wave ${18 + i * 6}s linear infinite`, opacity: 0.25 + i * 0.2 }}>
              <path d="M0 60 C150 100 350 20 600 60 C850 100 1050 20 1200 60 L1200 120 L0 120 Z" fill={i === 2 ? theme.background : i === 1 ? alpha(a, 0.6) : alpha(theme.primary, 0.5)} transform={`translate(0 ${i * 14})`} />
            </svg>
          ))}
        </div>
      );
    default:
      return null;
  }
}

/** Small divider under section headings, matching the decoration. */
export function Ornament({ theme }: { theme: SiteTheme }) {
  const a = theme.accent;
  const glyph =
    theme.decoration === 'hearts' ? '♥' : theme.decoration === 'stars' ? '✦' : theme.decoration === 'florals' ? '❀' : theme.decoration === 'balloons' || theme.decoration === 'confetti' ? '✺' : theme.decoration === 'leaves' ? '❦' : null;
  return (
    <div className="mx-auto mt-4 flex items-center justify-center gap-3" aria-hidden="true">
      <span className="h-px w-12" style={{ background: alpha(a, 0.7) }} />
      {glyph ? <span style={{ color: a, fontSize: 14 }}>{glyph}</span> : <span className="h-1.5 w-1.5 rotate-45" style={{ background: a }} />}
      <span className="h-px w-12" style={{ background: alpha(a, 0.7) }} />
    </div>
  );
}

// ------------------------------------------------------------------ particles

const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

/** Ambient moving decoration (confetti, balloons, petals...). Pure CSS animation, deterministic layout. */
export function Particles({ theme, density = 1 }: { theme: SiteTheme; density?: number }) {
  const count = Math.round((theme.animation === 'rich' ? 16 : theme.animation === 'subtle' ? 8 : 0) * density);
  const items = useMemo(() => Array.from({ length: count }, (_, i) => ({ i, left: rand(i + 1) * 100, delay: rand(i + 7) * -18, dur: 12 + rand(i + 3) * 12, size: 0.6 + rand(i + 11) * 0.8, drift: (rand(i + 5) - 0.5) * 120 })), [count]);
  if (!count || theme.decoration === 'none' || theme.decoration === 'geometric' || theme.decoration === 'waves') return null;
  const colors = [theme.accent, theme.primary, alpha(theme.accent, 0.6)];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {items.map(({ i, left, delay, dur, size, drift }) => {
        const color = colors[i % colors.length];
        const base: CSSProperties = { left: `${left}%`, animationDelay: `${delay}s`, animationDuration: `${dur}s`, animationIterationCount: 'infinite', animationTimingFunction: 'linear', ['--drift' as string]: `${drift}px` };
        switch (theme.decoration) {
          case 'confetti':
            return <span key={i} className="s-particle" style={{ ...base, animationName: 's-fall', width: 8 * size, height: 14 * size, background: [theme.accent, theme.primary, '#F2C14E', '#5BC0EB'][i % 4], borderRadius: 2 }} />;
          case 'balloons':
            return (
              <svg key={i} className="s-particle" viewBox="0 0 40 70" width={36 * size} style={{ ...base, top: 'auto', bottom: -80, animationName: 's-rise', animationDuration: `${dur + 6}s` }}>
                <ellipse cx="20" cy="20" rx="16" ry="19" fill={[theme.accent, theme.primary, '#F2C14E', '#5BC0EB', '#FF8FAB'][i % 5]} opacity="0.85" />
                <path d="M20 39 l-3 4 h6 z" fill={theme.primary} opacity="0.7" />
                <path d="M20 43 C 16 52, 24 58, 20 70" stroke={alpha(theme.primary, 0.5)} fill="none" />
              </svg>
            );
          case 'hearts':
            return <span key={i} className="s-particle" style={{ ...base, top: 'auto', bottom: -40, animationName: 's-rise', color, fontSize: 18 * size }}>♥</span>;
          case 'stars':
          case 'gold-frame':
            return (
              <span key={i} className="s-particle" style={{ left: `${left}%`, top: `${rand(i + 13) * 100}%`, animation: `s-twinkle ${2.5 + rand(i) * 3}s ease-in-out ${delay / 6}s infinite`, color: theme.accent, fontSize: theme.decoration === 'stars' ? 12 * size : 9 * size }}>✦</span>
            );
          case 'florals':
            return <span key={i} className="s-particle" style={{ ...base, animationName: 's-fall', width: 12 * size, height: 9 * size, background: alpha(theme.accent, 0.7), borderRadius: '70% 0 70% 0' }} />;
          case 'leaves':
            return <span key={i} className="s-particle" style={{ ...base, animationName: 's-fall', width: 14 * size, height: 7 * size, background: alpha(theme.accent, 0.65), borderRadius: '100% 0' }} />;
          default:
            return null;
        }
      })}
    </div>
  );
}
