import type { CSSProperties } from 'react';
import type { SiteTheme } from '../types';
import './seaside-promise.css';

/** Catalogue card for Seaside Promise: a painted sunset beach with an arch and the couple's names. */
export function SeasideThumb({ theme, className = 'aspect-[4/3]' }: { theme: SiteTheme; className?: string }) {
  const vars = { '--sp-teal': theme.primary, '--sp-gold': theme.accent, '--sp-pearl': theme.background, '--sp-ink': theme.text, '--sp-script': "'Great Vibes', cursive" } as CSSProperties;
  return (
    <div className={`sp-root sp-calm relative w-full overflow-hidden ${className}`} style={vars} aria-hidden="true">
      <div className="sp-css-beach">
        <div className="sp-css-sun" />
        <div className="sp-css-sea" />
        <div className="sp-css-glint" />
        <div className="sp-css-sand" />
      </div>
      <svg viewBox="0 0 100 100" className="absolute bottom-[14%] left-1/2 h-[46%] -translate-x-1/2" fill="none">
        <path d="M30 100V48a20 20 0 0 1 40 0v52" stroke="#fffaf1" strokeWidth="2.2" />
        {[[30, 52, 7], [36, 33, 6], [46, 28, 5], [28, 64, 5], [70, 78, 6], [66, 34, 4], [72, 90, 5]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#fbf3e6' : '#ffffff'} />
        ))}
      </svg>
      <div className="absolute inset-x-0 top-[9%] text-center text-white" style={{ textShadow: '0 2px 14px rgb(0 0 0 / .35)' }}>
        <p className="text-[7px] font-semibold tracking-[0.3em] uppercase">Together with their families</p>
        <p className="sp-script mt-1 text-[26px] leading-none">Ayesha &amp; Imran</p>
      </div>
    </div>
  );
}
