import type { CSSProperties } from 'react';
import { fontStack } from '../theme';
import type { SiteTheme } from '../types';
import { Ganesha, Lamp, Toran } from './art';
import './thirumanam.css';

/** Catalogue card for Thirumanam: toran, Ganesha, the gold temple arch, lamps and names. */
export function ThirumanamThumb({ theme, className = 'aspect-[4/3]' }: { theme: SiteTheme; className?: string }) {
  const vars = {
    '--tm-kumkum': theme.primary, '--tm-gold': theme.accent, '--tm-ivory': theme.background, '--tm-surface': theme.surface, '--tm-ink': theme.text,
    '--tm-head': fontStack(theme.headingFont), '--tm-body': fontStack(theme.bodyFont),
  } as CSSProperties;
  return (
    <div className={`tm-root tm-calm relative isolate w-full overflow-hidden ${className}`} style={vars} aria-hidden="true">
      <div className="tm-hero-bg" />
      <div className="absolute inset-x-0 top-0 [&_.tm-toran-unit]:w-[26px]"><Toran count={16} /></div>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-[9%]">
        <Ganesha className="w-[13%]" />
        <div className="relative mt-[2%] w-[30%]">
          <div className="tm-arch !p-[5px]"><div className="tm-arch-photo grid place-items-center"><span className="tm-monogram" style={{ fontSize: 34 }}>P &amp; K</span></div></div>
          <Lamp className="absolute -left-[46%] bottom-0 w-[34%]" />
          <Lamp className="absolute -right-[46%] bottom-0 w-[34%]" />
        </div>
        <p className="tm-names" style={{ fontSize: 30, marginTop: 6 }}>Priya &amp; Karthik</p>
      </div>
    </div>
  );
}
