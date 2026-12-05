/**
 * Ornaments for the Thirumanam design, drawn as SVG in gold line art: Ganesha, a toran of
 * mango leaves and marigolds, a brass kuthuvilakku lamp, a kalasam, marigold garlands and a
 * kolam border. Colours come from CSS variables so the template palette carries through.
 */
import type { CSSProperties } from 'react';

const GOLD = 'var(--tm-gold)';

/** Lord Ganesha, in simple gold line art, seated on a lotus. */
export function Ganesha({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tm-g-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff7e0" />
          <stop offset="1" stopColor="#f3dfae" />
        </linearGradient>
      </defs>
      <g fill="url(#tm-g-fill)" stroke={GOLD} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
        {/* halo */}
        <circle cx="60" cy="56" r="44" fill="none" strokeWidth="1.2" strokeDasharray="2 4" />
        {/* ears */}
        <path d="M44 46 C22 34 10 60 20 78 C27 90 41 86 45 72" />
        <path d="M76 46 C98 34 110 60 100 78 C93 90 79 86 75 72" />
        {/* body */}
        <path d="M34 126 C34 104 44 92 60 92 C76 92 86 104 86 126 Z" />
        {/* head */}
        <ellipse cx="60" cy="58" rx="19" ry="20" />
        {/* crown */}
        <path d="M43 40 L47 22 L53 31 L60 12 L67 31 L73 22 L77 40 Z" fill="var(--tm-gold-soft)" />
        <path d="M42 40 H78" strokeWidth="3" />
        {/* trunk */}
        <path d="M60 66 C58 82 52 92 46 98 C42 102 44 108 50 106 C54 104 54 100 51 99" fill="none" strokeWidth="5.5" />
        {/* tusk */}
        <path d="M67 70 L73 78" fill="none" strokeWidth="3" />
        {/* lotus base */}
        <path d="M24 126 C34 116 44 120 48 128 C52 116 68 116 72 128 C76 120 86 116 96 126 C88 136 32 136 24 126 Z" fill="var(--tm-gold-soft)" />
      </g>
      {/* eyes & tilak */}
      <g fill="var(--tm-ink)">
        <ellipse cx="52.5" cy="55" rx="1.8" ry="2.2" />
        <ellipse cx="67.5" cy="55" rx="1.8" ry="2.2" />
      </g>
      <path d="M60 44 V50" stroke="var(--tm-kumkum)" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="60" cy="52.5" r="1.6" fill="var(--tm-kumkum)" />
      {/* modak in hand */}
      <circle cx="78" cy="106" r="5" fill="#f7d98a" stroke={GOLD} strokeWidth="1.6" />
    </svg>
  );
}

/** One unit of the toran: a rope dip with a mango leaf or a marigold and jasmine string. */
function ToranUnit({ i }: { i: number }) {
  const leaf = i % 2 === 0;
  return (
    <svg viewBox="0 0 40 74" className="tm-toran-unit" style={{ animationDelay: `${-i * 0.45}s` } as CSSProperties} aria-hidden="true">
      <path d="M0 6 Q20 14 40 6" fill="none" stroke={GOLD} strokeWidth="2" />
      {leaf ? (
        <g>
          <path d="M20 10 C31 23 29 46 20 62 C11 46 9 23 20 10 Z" fill="url(#tm-leaf)" stroke="#2f5a26" strokeWidth=".8" />
          <path d="M20 13 V58" stroke="#d9e8b8" strokeWidth=".8" opacity=".8" />
        </g>
      ) : (
        <g>
          <line x1="20" y1="10" x2="20" y2="60" stroke="#e8e0c8" strokeWidth=".8" />
          <circle cx="20" cy="22" r="9.5" fill="url(#tm-marigold)" />
          <circle cx="20" cy="22" r="4" fill="#e8562a" opacity=".55" />
          {[36, 44, 52, 60].map((y) => <circle key={y} cx="20" cy={y} r="2.6" fill="#fffdf4" stroke="#e8dfc2" strokeWidth=".6" />)}
        </g>
      )}
    </svg>
  );
}

/** Thoranam across the top: mango leaves and marigolds on a gold rope, gently swaying. */
export function Toran({ count = 14, className = '' }: { count?: number; className?: string }) {
  return (
    <div className={`tm-toran ${className}`} aria-hidden="true">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="tm-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7aa64b" /><stop offset="1" stopColor="#3f6b2c" /></linearGradient>
          <radialGradient id="tm-marigold" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#ffd25e" /><stop offset=".6" stopColor="#f29d1e" /><stop offset="1" stopColor="#d9731a" /></radialGradient>
        </defs>
      </svg>
      {Array.from({ length: count }, (_, i) => <ToranUnit key={i} i={i} />)}
    </div>
  );
}

/** A vertical strand of marigolds with a jasmine tassel. */
export function Garland({ beads = 9, className = '', style }: { beads?: number; className?: string; style?: CSSProperties }) {
  const h = beads * 16 + 30;
  return (
    <svg viewBox={`0 0 24 ${h}`} className={`tm-garland ${className}`} style={style} aria-hidden="true">
      <line x1="12" y1="0" x2="12" y2={h - 18} stroke={GOLD} strokeWidth="1" />
      {Array.from({ length: beads }, (_, i) => (
        <circle key={i} cx="12" cy={10 + i * 16} r="7.5" fill={i % 3 === 2 ? '#fffdf4' : i % 2 ? '#f7b733' : '#f29d1e'} stroke={i % 3 === 2 ? '#e8dfc2' : '#d9731a'} strokeWidth=".8" />
      ))}
      <path d={`M12 ${h - 22} l-5 14 h10 z`} fill="var(--tm-gold-soft)" stroke={GOLD} strokeWidth=".8" />
    </svg>
  );
}

/** Brass kuthuvilakku with three flickering flames. */
export function Lamp({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 170" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tm-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a87a24" /><stop offset=".45" stopColor="#f3d488" /><stop offset="1" stopColor="#9a6c1c" />
        </linearGradient>
        <radialGradient id="tm-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd77a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
      </defs>
      <circle className="tm-lamp-glow" cx="40" cy="44" r="38" fill="url(#tm-glow)" />
      <g fill="url(#tm-brass)" stroke="#8a611a" strokeWidth=".8">
        <path d="M40 6 C46 12 46 18 40 22 C34 18 34 12 40 6 Z" />
        <rect x="37.5" y="22" width="5" height="22" rx="2" />
        <path d="M14 52 C20 64 60 64 66 52 Z" />
        <rect x="37" y="62" width="6" height="68" rx="3" />
        <ellipse cx="40" cy="90" rx="9" ry="4" />
        <ellipse cx="40" cy="112" rx="11" ry="4.5" />
        <path d="M22 160 C22 142 58 142 58 160 Z" />
        <rect x="16" y="158" width="48" height="8" rx="4" />
      </g>
      {[[18, 50], [40, 46], [62, 50]].map(([x, y], i) => (
        <path key={i} className="tm-flame" style={{ animationDelay: `${-i * 0.23}s` }} d={`M${x} ${y} C${x - 4} ${y - 6} ${x - 2} ${y - 13} ${x} ${y - 17} C${x + 2} ${y - 13} ${x + 4} ${y - 6} ${x} ${y} Z`} fill="#ffcf4d" stroke="#ff9a1f" strokeWidth=".8" />
      ))}
    </svg>
  );
}

/** Kalasam (sacred pot with mango leaves and coconut) for the top of the arch. */
export function Kalash({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 70 70" className={className} aria-hidden="true">
      <g stroke="#8a611a" strokeWidth=".8">
        <path d="M14 26 C20 18 26 16 35 22 C44 16 50 18 56 26 C48 24 42 26 35 30 C28 26 22 24 14 26 Z" fill="#5f8f3a" />
        <ellipse cx="35" cy="18" rx="8" ry="9" fill="#a8743a" />
        <path d="M22 30 H48 L46 36 C58 42 56 62 35 64 C14 62 12 42 24 36 Z" fill="url(#tm-brass-k)" />
        <path d="M22 46 H48" stroke="var(--tm-kumkum)" strokeWidth="2" />
      </g>
      <defs>
        <linearGradient id="tm-brass-k" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#a87a24" /><stop offset=".45" stopColor="#f3d488" /><stop offset="1" stopColor="#9a6c1c" /></linearGradient>
      </defs>
    </svg>
  );
}

/** A kolam (rangoli) band: dots and looping lines, used as a divider. */
export function Kolam({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 34" className={`tm-kolam ${className}`} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <g fill="none" stroke={GOLD} strokeWidth="1.3" strokeLinecap="round">
        <path d="M0 17 C10 3 20 3 30 17 C40 31 50 31 60 17 C70 3 80 3 90 17 C100 31 110 31 120 17 C130 3 140 3 150 17 C160 31 170 31 180 17 C190 3 200 3 210 17 C220 31 230 31 240 17" />
        <path d="M0 17 C10 31 20 31 30 17 C40 3 50 3 60 17 C70 31 80 31 90 17 C100 3 110 3 120 17 C130 31 140 31 150 17 C160 3 170 3 180 17 C190 31 200 31 210 17 C220 3 230 3 240 17" opacity=".55" />
      </g>
      <g fill={GOLD}>
        {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={15 + i * 30} cy="17" r="2" />)}
      </g>
      <circle cx="120" cy="17" r="5" fill="var(--tm-kumkum)" opacity=".85" />
    </svg>
  );
}

/** A small lotus, used on cards and the seal. */
export function Lotus({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 36" className={className} aria-hidden="true">
      <g fill="var(--tm-gold-soft)" stroke={GOLD} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M30 4 C38 12 38 24 30 32 C22 24 22 12 30 4 Z" />
        <path d="M30 32 C20 30 12 22 10 12 C20 14 27 22 30 32 Z" />
        <path d="M30 32 C40 30 48 22 50 12 C40 14 33 22 30 32 Z" />
        <path d="M30 32 C18 34 6 30 2 24 C12 22 22 26 30 32 Z" />
        <path d="M30 32 C42 34 54 30 58 24 C48 22 38 26 30 32 Z" />
      </g>
    </svg>
  );
}
