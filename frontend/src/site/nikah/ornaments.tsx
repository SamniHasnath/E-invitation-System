/** Decorative SVGs for the Nikah design, drawn in code (no image files). */
import { useId } from 'react';
import type React from 'react';

/** Eight-point star (khatam) tiling, a classic Islamic geometric motif. */
export function StarPattern({ className = '', opacity = 0.12, drift = true }: { className?: string; opacity?: number; drift?: boolean }) {
  const id = `nk-khatam-${useId().replace(/:/g, '')}`;
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${drift ? 'nk-drift' : ''} ${className}`} aria-hidden="true">
      <defs>
        <pattern id={id} width="64" height="64" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth="1" opacity={opacity}>
            <rect x="18" y="18" width="28" height="28" />
            <rect x="18" y="18" width="28" height="28" transform="rotate(45 32 32)" />
            <circle cx="32" cy="32" r="6" />
            <path d="M0 32h12M52 32h12M32 0v12M32 52v12" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** Hanging lantern with a warm glow. */
export function Lantern({ className = '', chain = 80 }: { className?: string; chain?: number }) {
  const id = `nk-glow-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox={`0 0 60 ${chain + 120}`} className={className} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="60%" stopColor="#e6cf8f" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#c9a14a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <line x1="30" y1="0" x2="30" y2={chain} stroke="var(--nk-gold)" strokeWidth="1.2" />
      <g transform={`translate(0 ${chain})`}>
        <circle className="nk-flicker" cx="30" cy="62" r="34" fill={`url(#${id})`} />
        <path d="M22 6h16l4 10H18z" fill="var(--nk-gold)" />
        <path d="M18 16h24l8 22-8 44H18l-8-44z" fill="var(--nk-deep)" stroke="var(--nk-gold)" strokeWidth="1.5" />
        <path d="M22 22h16l5 16-5 38H22l-5-38z" fill="#f5dc8e" opacity="0.85" />
        <path d="M30 22v54M17 38h26" stroke="var(--nk-gold)" strokeWidth="1" opacity="0.7" />
        <path d="M20 82h20l-4 8H24z" fill="var(--nk-gold)" />
        <circle cx="30" cy="96" r="3" fill="var(--nk-gold)" />
      </g>
    </svg>
  );
}

export function CrescentStar({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M40 10A23 23 0 1 0 40 54A24 24 0 0 1 40 10z" fill="currentColor" />
      <path d="M46 20l2 5.5 5.5 2-5.5 2L46 35l-2-5.5-5.5-2 5.5-2z" fill="currentColor" />
    </svg>
  );
}

/** Gold divider that draws outwards from the centre when its Reveal comes into view. */
export function Divider({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 24" className={`nk-divider mx-auto h-6 w-60 ${className}`} aria-hidden="true">
      <path className="d-line" d="M92 12H0" stroke="currentColor" strokeWidth="1" fill="none" />
      <path className="d-line" d="M148 12h92" stroke="currentColor" strokeWidth="1" fill="none" />
      <g className="d-gem" transform="translate(120 12)" fill="none" stroke="currentColor" strokeWidth="1.2">
        <g className="d-gem-spin">
          <rect x="-8" y="-8" width="16" height="16" />
          <rect x="-8" y="-8" width="16" height="16" transform="rotate(45)" />
        </g>
      </g>
      <circle className="d-dot" cx="100" cy="12" r="2" fill="currentColor" />
      <circle className="d-dot" cx="140" cy="12" r="2" fill="currentColor" />
    </svg>
  );
}

/** Pointed (mihrab) arch outline used to frame names and portraits. */
export function ArchOutline({ className = '', filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 320 420" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M2 418V200C2 96 96 34 160 3c64 31 158 93 158 197v218z" fill={filled ? 'color-mix(in srgb, var(--nk-deep) 55%, transparent)' : 'none'} stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <path d="M16 418V204C16 108 100 50 160 19c60 31 144 89 144 185v214" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * Corner bouquet like a printed Walima card: deep emerald leaves with gold veins,
 * peach roses and fine gold leaves. Drawn for the top-left corner; flip it for others.
 */
const LEAVES: [number, number, number, number][] = [
  [0, 0, 4, 1.25], [0, 0, 24, 1.35], [0, 0, 47, 1.3], [0, 0, 70, 1.25], [0, 0, 88, 1.15],
  [34, 18, -8, 0.9], [18, 34, 98, 0.9], [70, 8, 14, 0.85], [8, 70, 78, 0.85], [96, 34, 32, 0.7], [34, 96, 58, 0.7],
];
const ROSES: [number, number, number][] = [[58, 54, 25], [104, 22, 15], [22, 104, 15], [86, 84, 11]];

export function Foliage({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const leaf = `nk-leaf-${uid}`;
  const rose = `nk-rose-${uid}`;
  const gold = `nk-goldg-${uid}`;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={leaf} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0a3326" />
          <stop offset="55%" stopColor="#1f6b4f" />
          <stop offset="100%" stopColor="#3f8f6c" />
        </linearGradient>
        <radialGradient id={rose} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#fff1e3" />
          <stop offset="45%" stopColor="#f2c3a2" />
          <stop offset="100%" stopColor="#c9805c" />
        </radialGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6e3a8" />
          <stop offset="100%" stopColor="#b8862f" />
        </linearGradient>
      </defs>
      {/* gold filigree behind the bouquet */}
      <path d="M6 150C30 120 40 80 26 40M150 6C120 30 80 40 40 26" stroke={`url(#${gold})`} strokeWidth="1.2" fill="none" opacity="0.8" />
      {LEAVES.map(([x, y, r, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`}>
          <path d="M0 0C22-15 62-15 86 0C62 15 22 15 0 0Z" fill={`url(#${leaf})`} />
          <path d="M2 0H80" stroke={`url(#${gold})`} strokeWidth="0.9" opacity="0.75" />
        </g>
      ))}
      {[[120, 62, 40], [62, 120, 50], [130, 100, 28]].map(([x, y, r], i) => (
        <g key={`g${i}`} transform={`translate(${x} ${y}) rotate(${r}) scale(0.55)`}>
          <path d="M0 0C22-15 62-15 86 0C62 15 22 15 0 0Z" fill="none" stroke={`url(#${gold})`} strokeWidth="1.6" />
          <path d="M2 0H80" stroke={`url(#${gold})`} strokeWidth="1" />
        </g>
      ))}
      {ROSES.map(([x, y, r], i) => (
        <g key={`r${i}`} transform={`translate(${x} ${y})`}>
          <circle r={r} fill={`url(#${rose})`} />
          <path d={`M${-r * 0.55} ${r * 0.1}a${r * 0.55} ${r * 0.55} 0 1 1 ${r * 0.9} ${r * 0.35}`} stroke="#b06a47" strokeWidth="1" fill="none" opacity="0.7" />
          <path d={`M${-r * 0.3} ${-r * 0.05}a${r * 0.32} ${r * 0.32} 0 1 1 ${r * 0.5} ${r * 0.22}`} stroke="#a35d3c" strokeWidth="0.9" fill="none" opacity="0.75" />
          <circle r={r * 0.14} fill="#a35d3c" opacity="0.55" />
        </g>
      ))}
      {[[140, 30], [30, 140], [118, 128]].map(([x, y], i) => <circle key={`b${i}`} cx={x} cy={y} r="3.2" fill={`url(#${gold})`} />)}
    </svg>
  );
}

/** Foliage in two or four corners of a section or card. */
export function CornerFoliage({ size = 'w-40 @3xl:w-56', four = false, corners: only, className = '' }: { size?: string; four?: boolean; corners?: ('tl' | 'tr' | 'bl' | 'br')[]; className?: string }) {
  const corners = only ?? (four ? ['tl', 'tr', 'bl', 'br'] : ['tl', 'br']);
  const pos: Record<string, string> = { tl: 'left-0 top-0', tr: 'right-0 top-0 -scale-x-100', bl: 'left-0 bottom-0 -scale-y-100', br: 'right-0 bottom-0 -scale-100' };
  return (
    <>
      {corners.map((c) => (
        <div key={c} className={`pointer-events-none absolute ${pos[c]} ${size} ${className}`} aria-hidden="true">
          <Foliage className="nk-sway block w-full" />
        </div>
      ))}
    </>
  );
}

/** Peach and gold petals drifting down (decorative). */
export function Petals({ count = 16 }: { count?: number }) {
  const colours = ['#f2c3a2', '#e7a988', '#f6e3a8', '#ffd9c2', '#d9a35b'];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="nk-petal" style={{
          left: `${(i * 37 + 11) % 100}%`,
          width: 7 + (i % 4) * 2, height: 11 + (i % 3) * 3,
          background: colours[i % colours.length],
          animationDuration: `${11 + (i % 5) * 2.5}s`,
          animationDelay: `${-(i * 1.7) % 14}s`,
        } as React.CSSProperties} />
      ))}
    </div>
  );
}
