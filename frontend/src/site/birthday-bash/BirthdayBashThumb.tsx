import type { CSSProperties } from 'react';
import { fontStack } from '../theme';
import type { SiteTheme } from '../types';
import { moodOf } from './data';
import './birthday-bash.css';

const SAMPLE_AGE = { pastel: '10', neon: '21', golden: '60' } as const;

/** Catalogue card for Birthday Bash: the mood's hero in miniature — 3D age, cake, balloons. */
export function BirthdayBashThumb({ theme, className = 'aspect-[4/3]' }: { theme: SiteTheme; className?: string }) {
  const mood = moodOf(theme);
  const vars = {
    '--bb-primary': theme.primary, '--bb-accent': theme.accent, '--bb-bg': theme.background, '--bb-surface': theme.surface, '--bb-ink': theme.text,
    '--bb-head': fontStack(theme.headingFont), '--bb-body': fontStack(theme.bodyFont),
  } as CSSProperties;
  const balloons = [theme.primary, theme.accent, mood === 'golden' ? '#2f5d4a' : '#ffd37a'];
  return (
    <div className={`bb-root bb-${mood} bb-calm relative isolate w-full overflow-hidden ${className}`} style={vars} aria-hidden="true">
      <div className="bb-hero-bg" />
      {balloons.map((c, i) => (
        <span key={i} className="absolute rounded-[50%_50%_48%_48%]" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, ${c} 55%)`, width: '11%', aspectRatio: '0.85', left: `${[8, 80, 70][i]}%`, top: `${[14, 10, 46][i]}%`, boxShadow: mood === 'neon' ? `0 0 14px ${c}` : 'none' }} />
      ))}
      <div className="absolute inset-0 flex items-center justify-center gap-[4%] px-[8%]">
        <div className="flex flex-col items-center" style={{ containerType: 'inline-size', width: '44%' }}>
          <span className="bb-kicker" style={{ fontSize: 8 }}>Birthday</span>
          <span className="bb-age" style={{ marginTop: 0 }}>
            <span className="bb-age-spin" style={{ transform: 'rotateY(-18deg) rotateX(8deg)' }}>
              {Array.from({ length: 8 }, (_, i) => <span key={i} className="bb-age-layer" style={{ transform: `translateZ(${-i * 1.2}px)`, fontSize: 64 }}>{SAMPLE_AGE[mood]}</span>)}
              <span className="bb-age-face" style={{ fontSize: 64 }}>{SAMPLE_AGE[mood]}</span>
            </span>
          </span>
        </div>
        <div className="relative h-[62%] w-[44%]">
          <div className="absolute inset-x-[22%] top-[2%] flex justify-center gap-[5%]">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className="relative block h-[22px] w-[4px] rounded-sm" style={{ background: `repeating-linear-gradient(-45deg, ${theme.primary} 0 3px, #fff 3px 6px)` }}>
                <i className="absolute -top-[9px] left-1/2 block h-[9px] w-[6px] -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 50% 70%, #fff6c8, #ffb02e 70%)', boxShadow: '0 0 8px #ffb347' }} />
              </span>
            ))}
          </div>
          <div className="absolute inset-x-[22%] top-[22%] h-[30%] rounded-t-[10px]" style={{ background: `linear-gradient(${theme.primary} 0 22%, color-mix(in srgb, ${theme.primary} 14%, #fff) 22%)` }} />
          <div className="absolute inset-x-[8%] top-[50%] h-[38%] rounded-t-[10px]" style={{ background: `linear-gradient(${theme.accent} 0 20%, color-mix(in srgb, ${theme.accent} 12%, #fff) 20%)` }} />
          <div className="absolute inset-x-0 bottom-[4%] h-[8%] rounded-[50%]" style={{ background: mood === 'neon' ? '#2a1a4a' : '#fff', boxShadow: '0 6px 12px rgb(0 0 0 / .2)' }} />
        </div>
      </div>
    </div>
  );
}
