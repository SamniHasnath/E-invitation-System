import type { CSSProperties } from 'react';
import type { SiteTheme } from '../types';
import { Foliage, Lantern, StarPattern } from './ornaments';
import './nikah.css';

/** Catalogue card for the Nikah design: a miniature of its emerald & gold Walima card. */
export function NikahThumb({ theme, className = 'aspect-[4/3]', bride = 'Aysha', groom = 'Imran' }: { theme: SiteTheme; className?: string; bride?: string; groom?: string }) {
  const vars = { '--nk-jade': theme.primary, '--nk-gold': theme.accent, '--nk-ivory': theme.background, '--nk-ink': theme.text } as CSSProperties;
  return (
    <div className={`nk-root nk-calm relative isolate w-full overflow-hidden ${className}`} style={vars} aria-hidden="true">
      <div className="nk-hero-bg" />
      <StarPattern className="text-(--nk-gold)" opacity={0.1} drift={false} />
      <Lantern className="absolute top-0 left-[5%] h-[58%] w-[8%]" chain={60} />
      <Lantern className="absolute top-0 right-[5%] h-[70%] w-[8%]" chain={80} />
      <div className="relative flex h-full items-center justify-center py-[4%]">
        {/* the card */}
        <div className="relative h-full overflow-hidden rounded-[10px] shadow-2xl" style={{ aspectRatio: '5 / 7', containerType: 'inline-size' }}>
          <div className="nk-card-face" style={{ borderRadius: 10 }} />
          <span className="nk-card-frame" style={{ borderRadius: 7 }} />
          <div className="absolute left-0 top-0 w-[48%]"><Foliage className="block w-full" /></div>
          <div className="absolute right-0 bottom-0 w-[52%] -scale-100"><Foliage className="block w-full" /></div>
          <div className="absolute right-[10%] top-0 h-[28%] w-[13%]"><Lantern className="h-full w-full" chain={30} /></div>
          <div className="absolute inset-0 flex flex-col items-center justify-center px-[14%] text-center">
            <p lang="ar" dir="rtl" className="nk-arabic nk-gold-text text-[9cqw] leading-tight">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
            <p className="nk-display mt-[3cqw] text-[4.5cqw] text-(--nk-ivory)/85 italic">Together with their families</p>
            <p className="nk-script nk-gold-text mt-[1cqw] text-[15cqw] leading-[1.05]">{bride}</p>
            <p className="nk-script nk-gold-text text-[10cqw] leading-none">&amp;</p>
            <p className="nk-script nk-gold-text text-[15cqw] leading-[1.05]">{groom}</p>
            <p className="nk-display mt-[3cqw] text-[4.5cqw] text-(--nk-gold-light) italic">Nikah &amp; Walima</p>
          </div>
        </div>
      </div>
    </div>
  );
}
