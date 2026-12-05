import type { SiteTheme } from '../types';
import { IMG } from './data';
import './muslim-engagement.css';

/** Catalogue card for the Muslim Engagement design: the mihrab hero with the couple's names. */
export function MuslimEngagementThumb({ className = 'aspect-[4/3]' }: { theme?: SiteTheme; className?: string }) {
  return (
    <div className={`me-root w-full ${className}`} style={{ position: 'relative', overflow: 'hidden', background: '#f4ecdd' }} aria-hidden="true">
      <div className="absolute inset-0" style={{ backgroundImage: `url(${IMG.heroArch})`, backgroundSize: '100% auto', backgroundPosition: '50% 18%', backgroundRepeat: 'no-repeat' }} />
      <div className="absolute inset-x-[24%] top-[16%] flex flex-col items-center text-center" style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(251,246,236,.85), rgba(251,246,236,0) 75%)' }}>
        <p lang="ar" dir="rtl" className="font-arabic text-[10px] font-bold leading-none text-[#8a6424]">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <p className="foil mt-1 font-script text-[26px] leading-[1.05]">Zahra</p>
        <p className="font-serif text-[13px] italic leading-none text-[#9a7425]">&amp;</p>
        <p className="foil font-script text-[26px] leading-[1.05]">Rayyan</p>
        <p className="engrave mt-0.5 font-serif text-[9px] font-semibold italic">are getting engaged</p>
      </div>
    </div>
  );
}
