/**
 * Hand-drawn SVG artwork of the Nikkah Bloom design: blush roses and jasmine, brass
 * lanterns with tassels, sheer curtains, the dusk mosque skyline with palms, the
 * crescent moon, the ivory mihrab card frame, Quran & tasbih, candles and icons.
 * Colours read the design's CSS variables (rose = theme primary, gold = theme accent).
 */
import { useId, type CSSProperties } from 'react';

const ROSE = 'var(--nb-rose)';
const GOLD = 'var(--nb-gold)';

/** Gold gradient used by the frames and lanterns (unique id per instance). */
function GoldDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="var(--nb-gold-dark)" />
        <stop offset=".35" stopColor="var(--nb-gold-light)" />
        <stop offset=".6" stopColor="var(--nb-gold)" />
        <stop offset="1" stopColor="var(--nb-gold-dark)" />
      </linearGradient>
      <radialGradient id={`${id}glow`}>
        <stop offset="0" stopColor="#fff4cf" stopOpacity=".95" />
        <stop offset=".35" stopColor="#ffc96b" stopOpacity=".55" />
        <stop offset="1" stopColor="#ff9f43" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// ================================================================ flowers

/** A single blush rose seen from above: outer cupped petals, a spiral heart. */
export function Rose({ x = 0, y = 0, r = 20, tone = 0, bloom = false, delay = 0 }: { x?: number; y?: number; r?: number; tone?: number; bloom?: boolean; delay?: number }) {
  const id = useId().replace(/:/g, '');
  // tone 0 = blush, 1 = deeper rose, 2 = ivory
  const stops = [
    ['#fff4f2', 'var(--nb-rose-soft)', 'color-mix(in srgb, var(--nb-rose) 70%, #fff)'],
    ['#ffe9ec', 'color-mix(in srgb, var(--nb-rose) 55%, #fff)', 'var(--nb-rose)'],
    ['#ffffff', '#fbf1e6', '#ead9c2'],
  ][tone];
  const outer = Array.from({ length: 7 }, (_, i) => (i / 7) * 360);
  const mid = Array.from({ length: 5 }, (_, i) => (i / 5) * 360 + 30);
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={bloom ? 'nb-bloom' : undefined} style={bloom ? { animationDelay: `${delay}s` } : undefined}>
        <defs>
          <radialGradient id={`${id}p`} cx=".5" cy=".75" r=".9">
            <stop offset="0" stopColor={stops[0]} />
            <stop offset=".55" stopColor={stops[1]} />
            <stop offset="1" stopColor={stops[2]} />
          </radialGradient>
          <radialGradient id={`${id}c`}>
            <stop offset="0" stopColor={stops[2]} />
            <stop offset="1" stopColor={stops[1]} />
          </radialGradient>
        </defs>
        {outer.map((a) => (
          <path key={a} transform={`rotate(${a}) translate(0 ${-r * 0.42})`} d={`M0 ${r * 0.35} C ${-r * 0.75} ${r * 0.1} ${-r * 0.62} ${-r * 0.62} 0 ${-r * 0.6} C ${r * 0.62} ${-r * 0.62} ${r * 0.75} ${r * 0.1} 0 ${r * 0.35} Z`} fill={`url(#${id}p)`} stroke={stops[2]} strokeOpacity=".35" strokeWidth=".6" />
        ))}
        {mid.map((a) => (
          <path key={a} transform={`rotate(${a}) translate(0 ${-r * 0.2})`} d={`M0 ${r * 0.25} C ${-r * 0.5} ${r * 0.05} ${-r * 0.4} ${-r * 0.42} 0 ${-r * 0.4} C ${r * 0.4} ${-r * 0.42} ${r * 0.5} ${r * 0.05} 0 ${r * 0.25} Z`} fill={`url(#${id}p)`} stroke={stops[2]} strokeOpacity=".4" strokeWidth=".6" />
        ))}
        <circle r={r * 0.28} fill={`url(#${id}c)`} />
        <path d={`M${-r * 0.16} ${r * 0.02} C ${-r * 0.16} ${-r * 0.2} ${r * 0.18} ${-r * 0.2} ${r * 0.16} ${r * 0.02} C ${r * 0.14} ${r * 0.18} ${-r * 0.08} ${r * 0.16} ${-r * 0.06} ${0} C ${-r * 0.04} ${-r * 0.08} ${r * 0.06} ${-r * 0.08} ${r * 0.05} ${0}`} fill="none" stroke={stops[2]} strokeWidth={Math.max(0.6, r * 0.04)} strokeLinecap="round" opacity=".8" />
      </g>
    </g>
  );
}

/** Five-petal jasmine / baby's breath blossom. */
export function Blossom({ x, y, r = 5, delay = 0, bloom = false }: { x: number; y: number; r?: number; delay?: number; bloom?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={bloom ? 'nb-bloom' : undefined} style={bloom ? { animationDelay: `${delay}s` } : undefined}>
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} transform={`rotate(${a}) translate(0 ${-r * 0.55})`} rx={r * 0.38} ry={r * 0.6} fill="#fffdf9" stroke="#eadfcf" strokeWidth=".4" />
        ))}
        <circle r={r * 0.22} fill="var(--nb-gold-light)" />
      </g>
    </g>
  );
}

export function Leaf({ x, y, s = 1, rot = 0, tone = 0 }: { x: number; y: number; s?: number; rot?: number; tone?: number }) {
  const fill = ['#8fa58a', '#6f8a6b', '#a9bba2'][tone % 3];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M0 0 C 8 -6 22 -6 30 0 C 22 6 8 6 0 0 Z" fill={fill} />
      <path d="M2 0 H27" stroke="#ffffff" strokeOpacity=".35" strokeWidth=".7" />
    </g>
  );
}

type Spray = { roses: [number, number, number, number?][]; blossoms: [number, number, number?][]; leaves: [number, number, number, number, number?][] };

/** The big rose spray from the reference: top-left over the card. */
export const SPRAY_CORNER: Spray = {
  leaves: [
    [8, 70, 1.4, -150, 0], [40, 18, 1.3, -80, 1], [96, 22, 1.2, -30, 0], [140, 48, 1.1, 10, 2], [22, 120, 1.3, 160, 1], [70, 128, 1.2, 120, 0], [150, 96, 1, 30, 1], [118, 140, 1, 80, 2], [0, 160, 1.2, 170, 0],
  ],
  roses: [[60, 64, 36, 0], [118, 84, 28, 1], [26, 110, 24, 2], [98, 30, 20, 1], [152, 124, 17, 0], [72, 122, 20, 0], [142, 40, 14, 2]],
  blossoms: [[130, 30, 6], [150, 60, 5], [10, 40, 6], [42, 150, 5], [100, 150, 6], [170, 90, 5], [18, 76, 5], [140, 150, 4], [84, 6, 5]],
};
/** Small sprays for frame corners and the footer plaque. */
export const SPRAY_SMALL: Spray = {
  leaves: [[4, 30, 0.9, -160, 0], [44, 8, 0.8, -40, 1], [60, 34, 0.8, 20, 2], [20, 50, 0.8, 140, 0]],
  roses: [[30, 30, 16, 0], [56, 22, 11, 1], [14, 44, 10, 2]],
  blossoms: [[48, 44, 4], [8, 18, 4], [66, 8, 3.5], [34, 54, 3.5]],
};

export function RoseSpray({ spray, className = '', style, bloom = false, viewBox = '0 0 180 180' }: { spray: Spray; className?: string; style?: CSSProperties; bloom?: boolean; viewBox?: string }) {
  return (
    <svg viewBox={viewBox} className={className} style={style} aria-hidden="true" overflow="visible">
      {spray.leaves.map(([x, y, s, r, t], i) => <Leaf key={`l${i}`} x={x} y={y} s={s} rot={r} tone={t} />)}
      {spray.roses.map(([x, y, r, t], i) => <Rose key={`r${i}`} x={x} y={y} r={r} tone={t ?? 0} bloom={bloom} delay={0.5 + i * 0.12} />)}
      {spray.blossoms.map(([x, y, r], i) => <Blossom key={`b${i}`} x={x} y={y} r={r} bloom={bloom} delay={0.9 + i * 0.06} />)}
    </svg>
  );
}

// ================================================================ lanterns

/** Brass Moroccan lantern on a chain, with a glowing flame and a rose silk tassel. */
export function HangingLantern({ className = '', style, chain = 60, delay = 0, tassel = true }: { className?: string; style?: CSSProperties; chain?: number; delay?: number; tassel?: boolean }) {
  const id = useId().replace(/:/g, '');
  const top = chain;
  return (
    <svg viewBox={`0 0 80 ${top + 190}`} className={`nb-swing ${className}`} style={{ animationDelay: `${delay}s`, ...style }} aria-hidden="true" overflow="visible">
      <GoldDefs id={id} />
      <circle cx="40" cy={top + 80} r="64" fill={`url(#${id}glow)`} className="nb-glow" />
      <line x1="40" y1="0" x2="40" y2={top} stroke={`url(#${id}g)`} strokeWidth="2" strokeDasharray="5 3" />
      <circle cx="40" cy={top + 4} r="5" fill="none" stroke={`url(#${id}g)`} strokeWidth="2.2" />
      {/* dome cap */}
      <path d={`M40 ${top + 8} C 28 ${top + 18} 20 ${top + 28} 18 ${top + 40} H62 C 60 ${top + 28} 52 ${top + 18} 40 ${top + 8} Z`} fill={`url(#${id}g)`} />
      <path d={`M24 ${top + 34} Q40 ${top + 26} 56 ${top + 34}`} stroke="var(--nb-gold-dark)" strokeWidth="1" fill="none" opacity=".6" />
      <rect x="14" y={top + 40} width="52" height="7" rx="2.5" fill={`url(#${id}g)`} />
      {/* glass body */}
      <path d={`M17 ${top + 47} H63 L60 ${top + 112} H20 Z`} fill="#fff1c7" opacity=".9" />
      <ellipse cx="40" cy={top + 86} rx="18" ry="26" fill="#ffd27a" opacity=".55" />
      <path className="nb-flame" d={`M40 ${top + 98} C 33 ${top + 90} 36 ${top + 80} 40 ${top + 70} C 44 ${top + 80} 47 ${top + 90} 40 ${top + 98} Z`} fill="#ff9b3d" />
      <path className="nb-flame" d={`M40 ${top + 96} C 37 ${top + 91} 38 ${top + 86} 40 ${top + 81} C 42 ${top + 86} 43 ${top + 91} 40 ${top + 96} Z`} fill="#fff3c2" />
      {/* filigree cage */}
      {[24, 40, 56].map((x) => (
        <path key={x} d={`M${x - 7} ${top + 110} V${top + 66} Q${x} ${top + 52} ${x + 7} ${top + 66} V${top + 110}`} fill="none" stroke={`url(#${id}g)`} strokeWidth="2" />
      ))}
      {[62, 78, 94].map((y) => (
        <path key={y} d={`M18 ${top + y} H62`} stroke={`url(#${id}g)`} strokeWidth=".9" opacity=".7" />
      ))}
      <path d={`M17 ${top + 47} H63 L60 ${top + 112} H20 Z`} fill="none" stroke={`url(#${id}g)`} strokeWidth="2.6" />
      {/* base */}
      <rect x="15" y={top + 112} width="50" height="7" rx="2.5" fill={`url(#${id}g)`} />
      <path d={`M21 ${top + 119} H59 L50 ${top + 136} H30 Z`} fill={`url(#${id}g)`} />
      <circle cx="40" cy={top + 140} r="4.5" fill={`url(#${id}g)`} />
      {tassel && (
        <g className="nb-tassel" style={{ transformOrigin: `40px ${top + 144}px`, animationDelay: `${delay * 0.7}s` }}>
          <line x1="40" y1={top + 144} x2="40" y2={top + 152} stroke={`url(#${id}g)`} strokeWidth="1.5" />
          <circle cx="40" cy={top + 155} r="4" fill="color-mix(in srgb, var(--nb-rose) 70%, #fff)" />
          <path d={`M35 ${top + 158} Q34 ${top + 176} 31 ${top + 186} H49 Q46 ${top + 176} 45 ${top + 158} Z`} fill="color-mix(in srgb, var(--nb-rose) 60%, #fff)" />
          {[33, 36, 39, 42, 45, 48].map((x) => (
            <line key={x} x1={40 + (x - 40) * 0.6} y1={top + 160} x2={x} y2={top + 186} stroke="var(--nb-rose)" strokeOpacity=".45" strokeWidth=".7" />
          ))}
          <rect x="34.5" y={top + 158} width="11" height="3" rx="1" fill={`url(#${id}g)`} />
        </g>
      )}
    </svg>
  );
}

/** Low brass table lantern for the ground (bottom-right of the scene). */
export function TableLantern({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 70 120" className={className} style={style} aria-hidden="true" overflow="visible">
      <GoldDefs id={id} />
      <circle cx="35" cy="68" r="50" fill={`url(#${id}glow)`} className="nb-glow" />
      <path d={crescentPath(35, 9, 5)} fill={`url(#${id}g)`} />
      <path d="M35 16 C 24 24 18 32 17 40 H53 C 52 32 46 24 35 16 Z" fill={`url(#${id}g)`} />
      <path d="M17 42 H53 L50 92 H20 Z" fill="#ffe7a8" opacity=".92" />
      <path className="nb-flame" d="M35 84 C 29 77 32 70 35 62 C 38 70 41 77 35 84 Z" fill="#ff9b3d" />
      {[24, 35, 46].map((x) => <path key={x} d={`M${x - 5} 90 V60 Q${x} 50 ${x + 5} 60 V90`} fill="none" stroke={`url(#${id}g)`} strokeWidth="1.8" />)}
      <path d="M17 42 H53 L50 92 H20 Z" fill="none" stroke={`url(#${id}g)`} strokeWidth="2.4" />
      <rect x="13" y="92" width="44" height="7" rx="2" fill={`url(#${id}g)`} />
      <path d="M18 99 H52 L56 114 H14 Z" fill={`url(#${id}g)`} />
    </svg>
  );
}

// ================================================================ candles

export function Candle({ x, y, h = 40, w = 18 }: { x: number; y: number; h?: number; w?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={w / 2} cy={-h - 12} rx={w * 0.9} ry={w * 1.1} fill="#ffd98f" opacity=".28" className="nb-glow" style={{ filter: 'blur(3px)' }} />
      <rect x="0" y={-h} width={w} height={h} rx="3" fill="#fbf1e2" />
      <rect x="0" y={-h} width={w * 0.35} height={h} rx="3" fill="#ffffff" opacity=".6" />
      <ellipse cx={w / 2} cy={-h} rx={w / 2} ry="2.4" fill="#f1e2cc" />
      <line x1={w / 2} y1={-h} x2={w / 2} y2={-h - 4} stroke="#4a3520" strokeWidth="1" />
      <path className="nb-flame" d={`M${w / 2} ${-h - 3} C ${w / 2 - 4} ${-h - 8} ${w / 2 - 2} ${-h - 14} ${w / 2} ${-h - 19} C ${w / 2 + 2} ${-h - 14} ${w / 2 + 4} ${-h - 8} ${w / 2} ${-h - 3} Z`} fill="#ffb347" />
      <path className="nb-flame" d={`M${w / 2} ${-h - 4} C ${w / 2 - 1.6} ${-h - 7} ${w / 2 - 1} ${-h - 10} ${w / 2} ${-h - 13} C ${w / 2 + 1} ${-h - 10} ${w / 2 + 1.6} ${-h - 7} ${w / 2} ${-h - 4} Z`} fill="#fff6d0" />
    </g>
  );
}

// ================================================================ sky, mosque, palms

export const crescentPath = (x: number, y: number, r: number) =>
  `M${x + r * 0.2} ${y - r} A${r} ${r} 0 1 0 ${x + r * 0.2} ${y + r} A${r * 0.8} ${r * 0.8} 0 1 1 ${x + r * 0.2} ${y - r} Z`;

export const starPath = (x: number, y: number, outer: number, inner: number, points = 5) => {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / points) * i - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(x + r * Math.cos(a)).toFixed(2)} ${(y + r * Math.sin(a)).toFixed(2)} `;
  }
  return d + 'Z';
};

export function Moon({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 60 60" className={className} style={style} aria-hidden="true">
      <circle cx="30" cy="30" r="26" fill="#fff6dc" opacity=".25" />
      <path d={crescentPath(30, 30, 16)} fill="#fff4d6" />
    </svg>
  );
}

/** Mosque with a central dome, side domes and four minarets; windows glow at dusk. */
export function Mosque({ className = '', style, tone = '#b08aa0', far = false }: { className?: string; style?: CSSProperties; tone?: string; far?: boolean }) {
  const win = far ? 'rgb(255 220 160 / .55)' : '#ffd796';
  const minaret = (x: number, h: number, w = 12) => (
    <g key={x}>
      <rect x={x - w / 2} y={300 - h} width={w} height={h} fill={tone} />
      <rect x={x - w / 2 - 3} y={300 - h * 0.62} width={w + 6} height="5" fill={tone} />
      <rect x={x - w / 2 - 3} y={300 - h * 0.86} width={w + 6} height="5" fill={tone} />
      <path d={`M${x - w / 2} ${300 - h} L${x} ${300 - h - 30} L${x + w / 2} ${300 - h} Z`} fill={tone} />
      <path d={crescentPath(x, 300 - h - 38, 4)} fill={tone} />
      {!far && [0.3, 0.5, 0.75].map((f) => <rect key={f} className="nb-window" x={x - 2} y={300 - h * f} width="4" height="8" rx="2" fill={win} />)}
    </g>
  );
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" className={className} style={style} aria-hidden="true">
      {minaret(40, 220)}
      {minaret(360, 220)}
      {minaret(110, 170, 10)}
      {minaret(290, 170, 10)}
      {/* side domes */}
      <path d="M118 210 C 118 170 168 160 168 130 C 168 160 218 170 218 210 Z" fill={tone} transform="translate(-30 0) scale(1)" />
      <path d="M212 210 C 212 170 262 160 262 130 C 262 160 312 170 312 210 Z" fill={tone} />
      {/* main dome */}
      <path d="M120 200 C 120 120 160 104 200 86 C 240 104 280 120 280 200 Z" fill={tone} />
      <rect x="196" y="58" width="8" height="30" fill={tone} />
      <path d={crescentPath(200, 50, 7)} fill={tone} />
      <rect x="70" y="200" width="260" height="100" fill={tone} />
      <rect x="40" y="240" width="320" height="60" fill={tone} />
      {/* arched lit windows */}
      {!far && [100, 130, 160, 240, 270, 300].map((x) => (
        <path key={x} className="nb-window" d={`M${x - 7} 262 V246 Q${x} 234 ${x + 7} 246 V262 Z`} fill={win} style={{ animationDelay: `${(x % 7) * 0.3}s` }} />
      ))}
      {!far && <path className="nb-window" d="M186 290 V246 Q200 222 214 246 V290 Z" fill={win} />}
      {!far && [176, 200, 224].map((x) => <path key={x} className="nb-window" d={`M${x - 5} 220 V210 Q${x} 202 ${x + 5} 210 V220 Z`} fill={win} />)}
    </svg>
  );
}

export function Palm({ className = '', style, tone = '#8a6f86' }: { className?: string; style?: CSSProperties; tone?: string }) {
  const frond = (a: number, l: number) => (
    <path key={a} transform={`translate(50 40) rotate(${a})`} d={`M0 0 C ${l * 0.3} -12 ${l * 0.7} -10 ${l} 6 C ${l * 0.7} -2 ${l * 0.3} -2 0 4 Z`} fill={tone} />
  );
  return (
    <svg viewBox="0 0 100 220" className={className} style={style} aria-hidden="true" overflow="visible">
      <path d="M48 220 C 50 160 46 100 50 40 L54 40 C 52 100 56 160 56 220 Z" fill={tone} />
      {[-170, -140, -110, -70, -40, -10, 20].map((a, i) => frond(a, 46 + (i % 3) * 8))}
    </svg>
  );
}

/** Sheer ivory curtain with soft folds and a gold tie-back. */
export function Curtain({ className = '', style, flip = false, tieAt = 0.58 }: { className?: string; style?: CSSProperties; flip?: boolean; tieAt?: number }) {
  const id = useId().replace(/:/g, '');
  const ty = 600 * tieAt;
  return (
    <svg viewBox="0 0 160 600" preserveAspectRatio="none" className={`nb-curtain ${flip ? 'nb-right' : ''} ${className}`} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}f`} x1="0" x2="1">
          {Array.from({ length: 9 }, (_, i) => (
            <stop key={i} offset={i / 8} stopColor="#fffaf2" stopOpacity={i % 2 ? 0.42 : 0.82} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".2" />
          <stop offset="1" stopColor="#f2e0cc" stopOpacity=".35" />
        </linearGradient>
      </defs>
      <g transform={flip ? 'translate(160 0) scale(-1 1)' : undefined}>
      <path d={`M0 0 H150 C 140 ${ty * 0.5} 90 ${ty * 0.9} 46 ${ty} C 70 ${ty + 60} 110 ${ty + 140} 128 600 H0 Z`} fill={`url(#${id}f)`} />
      <path d={`M0 0 H150 C 140 ${ty * 0.5} 90 ${ty * 0.9} 46 ${ty} C 70 ${ty + 60} 110 ${ty + 140} 128 600 H0 Z`} fill={`url(#${id}s)`} />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} className="nb-twinkle" cx={10 + ((i * 37) % 120)} cy={20 + ((i * 83) % 560)} r={i % 3 ? 0.9 : 1.4} fill="var(--nb-gold-light)" style={{ animationDelay: `${-i * 0.4}s` }} />
      ))}
      <path d={`M30 ${ty - 6} Q52 ${ty + 2} 70 ${ty - 8}`} stroke={GOLD} strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="50" cy={ty} r="6" fill="var(--nb-gold-light)" stroke={GOLD} />
      </g>
    </svg>
  );
}

// ================================================================ the card frame

/** Ivory mihrab-arch card with a double gold border; stretches to its box. */
export function ArchCardFrame({ className = '' }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  // Ogee arch: shoulders at y=60, point at y=0, rectangular body down to 1000.
  const outer = 'M6 1000 V118 C6 78 64 70 122 52 C 168 38 190 24 200 4 C 210 24 232 38 278 52 C 336 70 394 78 394 118 V1000 Z';
  const inner = 'M18 988 V124 C18 90 70 82 126 66 C 168 54 188 40 200 22 C 212 40 232 54 274 66 C 330 82 382 90 382 124 V988 Z';
  return (
    <svg viewBox="0 0 400 1000" preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--nb-gold-dark)" />
          <stop offset=".3" stopColor="var(--nb-gold-light)" />
          <stop offset=".55" stopColor="var(--nb-gold)" />
          <stop offset=".8" stopColor="var(--nb-gold-light)" />
          <stop offset="1" stopColor="var(--nb-gold-dark)" />
        </linearGradient>
        <radialGradient id={`${id}p`} cx=".5" cy=".1" r="1.1">
          <stop offset="0" stopColor="#fffefb" />
          <stop offset=".6" stopColor="#fdf7ee" />
          <stop offset="1" stopColor="#f5ead9" />
        </radialGradient>
      </defs>
      <path d={outer} fill={`url(#${id}p)`} />
      <path d={outer} fill="none" stroke={`url(#${id}g)`} strokeWidth="5" vectorEffect="non-scaling-stroke" />
      <path d={inner} fill="none" stroke={`url(#${id}g)`} strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// ================================================================ Quran, tasbih, plaque

export function QuranAndTasbih({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const pearls = Array.from({ length: 33 }, (_, i) => {
    const t = (i / 33) * Math.PI * 2;
    return [150 + Math.cos(t) * 70 + Math.sin(t * 2) * 8, 88 + Math.sin(t) * 22];
  });
  return (
    <svg viewBox="0 0 260 130" className={className} style={style} aria-hidden="true" overflow="visible">
      <defs>
        <linearGradient id="nbBook" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2f5a4a" />
          <stop offset="1" stopColor="#173528" />
        </linearGradient>
        <radialGradient id="nbPearl" cx=".35" cy=".3">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".6" stopColor="#f6ede2" />
          <stop offset="1" stopColor="#d8c7b1" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="112" rx="120" ry="12" fill="#6b4a3a" opacity=".18" />
      {/* book: pages then cover, seen in perspective */}
      <path d="M14 70 L120 48 L204 70 L98 96 Z" fill="#f3e8d4" />
      <path d="M14 70 L98 96 V106 L14 80 Z" fill="#e6d6bb" />
      <path d="M98 96 L204 70 V80 L98 106 Z" fill="#d9c6a6" />
      <path d="M10 64 L118 40 L208 64 L100 90 Z" fill="url(#nbBook)" />
      <path d="M26 64 L118 44 L192 64 L100 84 Z" fill="none" stroke={GOLD} strokeWidth="1.6" />
      <path d={starPath(108, 64, 12, 6, 8)} fill="var(--nb-gold-light)" transform="matrix(1 0 -.35 .45 30 35)" />
      {/* tasbih */}
      {pearls.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.2" fill="url(#nbPearl)" stroke="#cdbb9f" strokeWidth=".4" />)}
      <circle cx="226" cy="98" r="7" fill="var(--nb-gold-light)" stroke={GOLD} />
      <path d="M228 104 Q236 118 232 128 M228 104 Q224 118 222 128" stroke={ROSE} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// ================================================================ icons

export function NbIcon({ name, className = '' }: { name: 'calendar' | 'clock' | 'pin' | 'heart' | 'moon' | 'dress' | 'gift' | 'phone' | 'mail' | 'chat'; className?: string }) {
  const p = { className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
  switch (name) {
    case 'calendar': return <svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /><circle cx="12" cy="15" r="1.4" fill="currentColor" /></svg>;
    case 'clock': return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
    case 'pin': return <svg {...p}><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.4" /></svg>;
    case 'heart': return <svg {...p} fill="currentColor" stroke="none"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z" /></svg>;
    case 'moon': return <svg {...p}><path d={crescentPath(12, 12, 8)} fill="currentColor" stroke="none" /></svg>;
    case 'dress': return <svg {...p}><path d="M9 3h6l-1 5 4 12H6l4-12-1-5Z" /><path d="M10 8h4" /></svg>;
    case 'gift': return <svg {...p}><rect x="4" y="10" width="16" height="10" rx="1.5" /><path d="M3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-4 0M12 7c2-4 6-3 4 0" /></svg>;
    case 'phone': return <svg {...p}><path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z" /></svg>;
    case 'mail': return <svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6 8.5 7 8.5-7" /></svg>;
    case 'chat': return <svg {...p}><path d="M4 18.5 5.2 15A7.5 7.5 0 1 1 8 18l-4 .5Z" /></svg>;
  }
}

/** Ornamental divider: gold rules with a small heart, as on the card. */
export function HeartDivider({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 20" className={className} aria-hidden="true">
      <path d="M4 10 H92 M128 10 H216" stroke={GOLD} strokeWidth="1" />
      <path d="M92 10 C 98 4 104 4 106 10 M128 10 C 122 4 116 4 114 10" stroke={GOLD} strokeWidth="1" fill="none" />
      <path d="M110 16 s-6-3.8-6-8.2a3.3 3.3 0 0 1 6-1.9a3.3 3.3 0 0 1 6 1.9c0 4.4-6 8.2-6 8.2Z" fill={ROSE} />
      <circle cx="40" cy="10" r="1.8" fill={GOLD} />
      <circle cx="180" cy="10" r="1.8" fill={GOLD} />
    </svg>
  );
}
