import type { CSSProperties } from 'react';
import { fontStack } from '../theme';
import type { SiteTheme } from '../types';
import { Ganesha, Lamp, Toran } from './art';
import './thirumanam.css';

/** Catalogue card for Thirumanam: the ornate floral arch frame on a colourful backdrop, with toran, Ganesha, lamps and names. */
export function ThirumanamThumb({ theme, className = 'aspect-[4/3]' }: { theme: SiteTheme; className?: string }) {
  const vars = {
    '--tm-kumkum': theme.primary, '--tm-gold': theme.accent, '--tm-ivory': theme.background, '--tm-surface': theme.surface, '--tm-ink': theme.text,
    '--tm-head': fontStack(theme.headingFont), '--tm-body': fontStack(theme.bodyFont),
  } as CSSProperties;
  return (
    <div className={`tm-root tm-calm relative isolate w-full overflow-hidden ${className}`} style={vars} aria-hidden="true">
      <div className="tm-thumb-sheet">
        <div className="tm-thumb-sheet-inner">
          <Ganesha className="w-[22%]" />
          <div className="tm-arch mt-[4%] w-[46%] !p-[4px]"><div className="tm-arch-photo grid place-items-center"><span className="tm-monogram" style={{ fontSize: 26 }}>P &amp; K</span></div></div>
          <p className="tm-names whitespace-nowrap" style={{ fontSize: 19, marginTop: 4 }}>Priya &amp; Karthik</p>
        </div>
      </div>
      <Lamp className="absolute bottom-[8%] left-[12%] w-[9%]" />
      <Lamp className="absolute right-[12%] bottom-[8%] w-[9%]" />
      <div className="absolute inset-x-0 top-0 z-10 [&_.tm-toran-unit]:w-[24px]"><Toran count={16} /></div>
    </div>
  );
}
