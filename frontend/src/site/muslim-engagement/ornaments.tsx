/**
 * Gold SVG ornaments of the Muslim Engagement design: fanous lantern, medallion,
 * divider, corner, programme icons, floating crescents/stars, the arched ceremony
 * frame and the countdown tile. Ported 1:1 from the original preview.
 */
import type { CSSProperties, ReactNode } from 'react';

export const GOLD = 'var(--gold)';
const GOLD_SOFT = 'var(--gold-soft)';

/** Crescent path centred on (x, y) with radius r. */
export const crescent = (x: number, y: number, r: number) =>
  `M${x + r * 0.2} ${y - r} A${r} ${r} 0 1 0 ${x + r * 0.2} ${y + r} A${r * 0.8} ${r * 0.8} 0 1 1 ${x + r * 0.2} ${y - r} Z`;

/** n-pointed star centred on (x, y). */
export const star = (x: number, y: number, outer: number, inner: number, points = 5) => {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / points) * i - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(x + r * Math.cos(a)).toFixed(2)} ${(y + r * Math.sin(a)).toFixed(2)} `;
  }
  return d + 'Z';
};

export const GoldGradient = ({ id }: { id: string }) => (
  <linearGradient id={id} x1="0" x2="1">
    <stop offset="0" stopColor="#9a7425" />
    <stop offset=".5" stopColor="#f3d98a" />
    <stop offset="1" stopColor="#9a7425" />
  </linearGradient>
);

/** Standing fanous lantern with a flickering flame. */
export function FanousLantern({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 60 160" className={className} style={style} aria-hidden="true">
      <defs>
        <GoldGradient id="fz" />
        <radialGradient id="fzHalo">
          <stop offset="0" stopColor="#ffd77a" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fzGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset="1" stopColor="#ffb447" />
        </linearGradient>
      </defs>
      <circle cx="30" cy="86" r="32" fill="url(#fzHalo)" className="glow" />
      <circle cx="30" cy="6" r="4" fill="none" stroke="url(#fz)" strokeWidth="2" />
      <path d={crescent(30, 18, 5)} fill="url(#fz)" />
      <path d="M30 26 C 18 34 14 44 14 52 H46 C46 44 42 34 30 26 Z" fill="url(#fz)" />
      <rect x="12" y="52" width="36" height="5" rx="1.5" fill="url(#fz)" />
      <path d="M14 57 H46 L50 112 H10 Z" fill="url(#fzGlass)" />
      <path className="flame" d="M30 100 C 24 92 27 84 30 76 C 33 84 36 92 30 100 Z" fill="#ff9a2e" />
      {[17, 30, 43].map((x) => (
        <path key={x} d={`M${x - 5} 108 V72 Q${x} 62 ${x + 5} 72 V108`} fill="none" stroke="url(#fz)" strokeWidth="1.8" />
      ))}
      <path d="M14 57 H46 L50 112 H10 Z" fill="none" stroke="url(#fz)" strokeWidth="2.4" />
      <rect x="8" y="112" width="44" height="6" rx="2" fill="url(#fz)" />
      <path d="M14 118 H46 L40 138 H20 Z" fill="url(#fz)" />
      <path d="M16 138 H44 L50 150 H10 Z" fill="url(#fz)" />
      <ellipse cx="30" cy="152" rx="24" ry="4" fill="url(#fz)" />
    </svg>
  );
}

/** Eight-point geometric medallion. */
export function Medallion({ className = '', draw = false }: { className?: string; draw?: boolean }) {
  const square = (rot: number, r: number) =>
    `M${[0, 1, 2, 3]
      .map((i) => {
        const a = (Math.PI / 2) * i + (rot * Math.PI) / 180;
        return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`;
      })
      .join('\n  L')} Z`;
  return (
    <svg viewBox="0 0 200 200" className={`${className} ${draw ? 'draw' : ''}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d={square(0, 80)} />
      <path d={square(45, 80)} />
      <path d={square(22.5, 56)} />
      <path d={square(67.5, 56)} />
      <path d={star(100, 100, 34, 18, 8)} />
      <path d="M100 82 A18 18 0 1 1 99.9 82 Z" />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (Math.PI / 4) * i;
        return <path key={i} d={`M${100 + 34 * Math.cos(a)} ${100 + 34 * Math.sin(a)} L${100 + 80 * Math.cos(a)} ${100 + 80 * Math.sin(a)}`} />;
      })}
      <path d="M100 6 A94 94 0 1 1 99.9 6 Z" strokeDasharray="2 7" />
    </svg>
  );
}

/** Gold divider with an eight-point star. */
export function Divider({ className = '', light = false }: { className?: string; light?: boolean }) {
  const c = light ? GOLD_SOFT : GOLD;
  return (
    <svg viewBox="0 0 240 24" className={className} aria-hidden="true" fill="none" stroke={c} strokeWidth="1.2">
      <path d="M4 12 H92 M148 12 H236" />
      <path d="M92 12 C 100 2 108 2 112 12 C 108 22 100 22 92 12 Z M148 12 C 140 2 132 2 128 12 C 132 22 140 22 148 12 Z" />
      <path d={star(120, 12, 9, 4, 8)} fill={c} stroke="none" />
      <circle cx="40" cy="12" r="2" fill={c} />
      <circle cx="200" cy="12" r="2" fill={c} />
    </svg>
  );
}

export function Corner({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden="true" fill="none" stroke={GOLD} strokeWidth="1.4">
      <path d="M2 58 V14 Q2 2 14 2 H58" />
      <path d="M8 58 V18 Q8 8 18 8 H58" strokeWidth=".8" />
      <path d={star(20, 20, 7, 3, 8)} fill={GOLD} stroke="none" />
    </svg>
  );
}

export type IconName = 'quran' | 'rings' | 'feast' | 'dress' | 'pin' | 'home' | 'gift';

export function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const p = { className, 'aria-hidden': true, viewBox: '0 0 64 64', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  switch (name) {
    case 'quran':
      return (
        <svg {...p}>
          <path d="M10 26 Q22 20 32 26 Q42 20 54 26 V44 Q42 38 32 44 Q22 38 10 44 Z" fill="#1f6b4f" stroke="var(--gold)" />
          <path d="M32 26 V44" stroke="var(--gold)" />
          <path d={star(21, 34, 3.4, 1.5, 8)} fill="var(--gold)" stroke="none" />
          <path d={star(43, 34, 3.4, 1.5, 8)} fill="var(--gold)" stroke="none" />
          <path d="M14 58 L32 44 L50 58 M20 58 L32 50 L44 58" stroke="#8a5a2a" strokeWidth="2.2" />
        </svg>
      );
    case 'rings':
      return (
        <svg {...p}>
          <circle cx="25" cy="38" r="13" stroke="var(--gold)" strokeWidth="3" />
          <circle cx="39" cy="38" r="13" stroke="var(--gold)" strokeWidth="3" />
          <path d="M39 25 L35 19 L39 13 L43 19 Z" fill="#cfeaf3" stroke="#7fb3c4" />
        </svg>
      );
    case 'feast':
      return (
        <svg {...p}>
          <path d="M10 34 H54 C54 46 44 54 32 54 C20 54 10 46 10 34 Z" fill="var(--gold-soft)" stroke="var(--gold)" />
          <path d="M14 34 C 18 24 46 24 50 34" fill="#f1d9a2" stroke="#c99a4a" />
          {[22, 30, 38, 44].map((x) => (
            <ellipse key={x} cx={x} cy={30 - (x % 3)} rx="3" ry="1.8" fill="#7a3b16" stroke="none" />
          ))}
          <path d="M26 18 Q28 12 26 8 M34 18 Q36 12 34 8" stroke="var(--ink-soft)" />
        </svg>
      );
    case 'dress':
      return (
        <svg {...p}>
          <path d="M26 8 Q32 4 38 8 L40 16 L50 56 H14 L24 16 Z" fill="var(--base-2)" stroke="var(--gold)" />
          <path d="M24 16 Q32 22 40 16" stroke="var(--gold)" />
          <path d="M16 50 H48 M18 46 H46" stroke="var(--gold)" strokeWidth="2" />
          <path d={star(32, 32, 4, 1.8, 8)} fill="var(--gold)" stroke="none" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...p}>
          <path d="M32 58 C 20 42 14 34 14 24 A18 18 0 0 1 50 24 C 50 34 44 42 32 58 Z" fill="var(--gold-soft)" stroke="var(--gold)" />
          <path d={crescent(32, 24, 7)} fill="var(--accent)" stroke="none" />
        </svg>
      );
    case 'home':
      return (
        <svg {...p}>
          <path d="M16 30 C 14 18 28 14 32 6 C 36 14 50 18 48 30 Z" fill="var(--gold-soft)" stroke="var(--gold)" />
          <path d="M16 30 V56 H48 V30" stroke="var(--gold)" />
          <path d="M26 56 V44 Q32 34 38 44 V56" fill="var(--accent)" stroke="var(--gold)" />
        </svg>
      );
    case 'gift':
      return (
        <svg {...p}>
          <rect x="12" y="28" width="40" height="26" rx="2" fill="var(--accent)" stroke="var(--gold)" />
          <rect x="10" y="22" width="44" height="8" rx="2" fill="var(--accent)" stroke="var(--gold)" />
          <path d="M32 22 V54" stroke="var(--gold)" strokeWidth="3" />
          <path d="M32 22 C 24 10 14 16 22 22 M32 22 C 40 10 50 16 42 22" stroke="var(--gold)" strokeWidth="2" />
          <path d={star(22, 42, 3.5, 1.5, 8)} fill="var(--gold)" stroke="none" />
        </svg>
      );
    default:
      return null;
  }
}

/** Small bobbing ornaments scattered on the ceremonies section. */
export function Floater({ kind, className = '', style }: { kind: 'crescent' | 'star' | 'lantern' | 'rose' | 'bud'; className?: string; style?: CSSProperties }) {
  const p = { className: `bob ${className}`, style, 'aria-hidden': true } as const;
  if (kind === 'crescent')
    return (
      <svg viewBox="0 0 40 40" {...p}>
        <path d={crescent(20, 20, 16)} fill="var(--gold)" />
        <path d={star(31, 13, 4, 1.7)} fill="var(--gold)" />
      </svg>
    );
  if (kind === 'star')
    return (
      <svg viewBox="0 0 40 40" {...p}>
        <path d={star(20, 20, 18, 8, 8)} fill="var(--gold)" />
        <circle cx="20" cy="20" r="4" fill="var(--gold-soft)" />
      </svg>
    );
  if (kind === 'lantern')
    return (
      <svg viewBox="0 0 30 60" {...p}>
        <line x1="15" y1="0" x2="15" y2="10" stroke="var(--gold)" />
        <path d="M15 10 L21 16 H9 Z" fill="var(--gold)" />
        <path d="M9 16 H21 L24 38 L15 48 L6 38 Z" fill="#ffe3a0" stroke="var(--gold)" strokeWidth="1.6" />
        <path d="M15 24 C 12 28 13 32 15 36 C 17 32 18 28 15 24 Z" fill="#ff9a2e" className="flame" />
      </svg>
    );
  if (kind === 'rose')
    return (
      <svg viewBox="0 0 40 40" {...p}>
        <circle cx="20" cy="20" r="13" fill="var(--accent)" />
        <path d="M20 10 C 28 12 28 24 20 26 C 14 24 14 16 20 16 C 24 16 24 22 20 22" fill="none" stroke="#ffffff66" strokeWidth="1.5" />
        <path d="M8 30 Q4 36 10 38 Q12 32 8 30 Z" fill="#3e8f46" />
      </svg>
    );
  return (
    <svg viewBox="0 0 30 30" {...p}>
      <path d="M15 3 C 20 10 20 18 15 27 C 10 18 10 10 15 3 Z" fill="#fffaf0" stroke="#e0d3b5" />
      <path d="M3 15 C 10 10 18 10 27 15 C 18 20 10 20 3 15 Z" fill="#fffaf0" stroke="#e0d3b5" />
      <circle cx="15" cy="15" r="2.5" fill="var(--gold)" />
    </svg>
  );
}

/** Mihrab-arched ivory frame with a gold jali base, used for the ceremony cards. */
export function ArchFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto w-[300px]">
      <svg viewBox="0 0 300 96" className="relative z-10 -mb-[2px] block w-full" aria-hidden="true">
        <defs>
          <GoldGradient id="ag" />
        </defs>
        <path d="M4.5 96 V70 C4.5 44 110 46 150 22 C190 46 295.5 44 295.5 70 V96" fill="none" stroke="url(#ag)" strokeWidth="9" />
        <path d="M13 96 V72 C13 52 112 56 150 32 C188 56 287 52 287 72 V96" fill="var(--ivory)" stroke="url(#ag)" strokeWidth="2" />
        <path d="M150 22 V12" stroke="url(#ag)" strokeWidth="2.5" />
        <path d={crescent(150, 7, 6)} fill="url(#ag)" />
        <path d="M30 92 C30 66 118 70 150 48 C182 70 270 66 270 92" fill="none" stroke="var(--gold)" strokeWidth="1" strokeDasharray="1 4" strokeLinecap="round" />
        {[60, 100, 200, 240].map((x) => (
          <path key={x} d={star(x, x < 150 ? 58 - (x - 30) / 5 : 58 - (270 - x) / 5, 5, 2.2, 8)} fill="var(--accent)" stroke="#f3d98a" strokeWidth=".8" />
        ))}
      </svg>
      <div className="relative border-x-[9px] px-5 pb-6 pt-2 text-center" style={{ borderImage: 'linear-gradient(180deg,#9a7425,#f3d98a,#9a7425) 1', background: 'var(--ivory)' }}>
        {children}
      </div>
      <svg viewBox="0 0 300 70" className="-mt-[2px] block w-full overflow-visible" aria-hidden="true">
        <defs>
          <GoldGradient id="pg" />
        </defs>
        <rect x="6" y="0" width="288" height="12" rx="3" fill="url(#pg)" />
        <rect x="18" y="12" width="264" height="22" fill="var(--base-2)" />
        {Array.from({ length: 11 }).map((_, i) => (
          <path key={i} d={star(24 + i * 25.2, 23, 8, 3.6, 8)} fill="#f3d98a" />
        ))}
        <rect x="10" y="34" width="280" height="8" rx="3" fill="url(#pg)" />
        <rect x="26" y="42" width="248" height="10" fill="url(#pg)" opacity=".8" />
      </svg>
      <FanousLantern className="pop-z absolute -bottom-1 -left-6 w-9" />
      <FanousLantern className="pop-z absolute -bottom-1 -right-6 w-9" />
    </div>
  );
}

/** Eight-point star tile for one countdown unit. */
export function CountTile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="count3d relative h-[66px] w-[66px]">
        <svg viewBox="0 0 66 66" className="absolute inset-0 h-full w-full drop-shadow-[0_4px_10px_rgba(0,0,0,.4)]" aria-hidden="true">
          <rect x="11" y="11" width="44" height="44" rx="3" fill="var(--base-2)" stroke="#f3d98a" strokeWidth="2.2" />
          <rect x="11" y="11" width="44" height="44" rx="3" fill="var(--base-2)" stroke="#f3d98a" strokeWidth="2.2" transform="rotate(45 33 33)" />
          <rect x="15" y="15" width="36" height="36" rx="2" fill="var(--base-2)" />
          <circle cx="33" cy="33" r="18" fill="none" stroke="#f3d98a" strokeWidth=".8" opacity=".6" />
        </svg>
        <span className="absolute inset-x-0 top-[20px] text-center font-display text-xl font-semibold text-[#fff6dc] tabular-nums [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">{value}</span>
      </div>
      <span className="mt-1.5 font-display text-[11px] font-bold tracking-[.2em] text-[#5c4422] uppercase">{label}</span>
    </div>
  );
}
