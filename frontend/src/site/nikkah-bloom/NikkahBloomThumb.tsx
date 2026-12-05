import type { CSSProperties } from 'react';
import type { SiteTheme } from '../types';
import { NB_SCENE_PHOTO } from './data';
import './nikkah-bloom.css';

/** Catalogue card for Nikkah Bloom: the real Nikkah scene photo over a soft wash of itself. */
export function NikkahBloomThumb({ theme, className = 'aspect-[4/3]' }: { theme: SiteTheme; className?: string }) {
  const vars = {
    '--nb-rose': theme.primary, '--nb-gold': theme.accent, '--nb-ivory': theme.background, '--nb-ink': theme.text,
    position: 'relative', overflow: 'hidden',
  } as unknown as CSSProperties;
  return (
    <div className={`nb-root nb-calm w-full ${className}`} style={vars} aria-hidden="true">
      <img src={NB_SCENE_PHOTO} alt="" loading="lazy" className="absolute inset-0 h-full w-full scale-125 object-cover blur-xl saturate-125" />
      <div className="absolute inset-0 bg-[#fbeee6]/25" />
      <img src={NB_SCENE_PHOTO} alt="" loading="lazy" className="absolute inset-y-0 left-1/2 h-full w-auto max-w-none -translate-x-1/2 shadow-[0_0_40px_rgba(80,40,40,.35)]" />
    </div>
  );
}
