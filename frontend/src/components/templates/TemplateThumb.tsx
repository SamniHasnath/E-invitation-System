import { assetUrl } from '../../services/api/domain';
import { HeroDecor, Particles } from '../../site/Decorations';
import { alpha, fontStack, isScript, resolveTheme, themeVars } from '../../site/theme';
import type { SiteTheme } from '../../site/types';
import '../../site/site.css';
import { NikahThumb } from '../../site/nikah/NikahThumb';
import { SeasideThumb } from '../../site/seaside-promise/SeasideThumb';
import { MuslimEngagementThumb } from '../../site/muslim-engagement/MuslimEngagementThumb';
import { NikkahBloomThumb } from '../../site/nikkah-bloom/NikkahBloomThumb';
import { BirthdayBashThumb } from '../../site/birthday-bash/BirthdayBashThumb';
import { ThirumanamThumb } from '../../site/thirumanam/ThirumanamThumb';
import { EternalVowsThumb } from '../../site/eternal-vows/EternalVowsThumb';

const SAMPLE: Record<string, [string, string]> = {
  wedding: ['Ayesha & Imran', 'are getting married'],
  birthday: ['Sam', 'is turning 21!'],
  engagement: ['Nila & Arjun', 'are engaged'],
  anniversary: ['Ruwan & Malini', '25 years of love'],
  corporate: ['Leadership Summit', 'Northwind Group invites you'],
};

/**
 * A live miniature of the template's hero, drawn from its theme (colours, fonts,
 * decoration, layout). Used when no thumbnail image has been uploaded.
 */
export function TemplateThumb({ theme: raw, name, category, thumbnailUrl, className = 'aspect-[4/3]' }: { theme: Partial<SiteTheme>; name: string; category?: string | null; thumbnailUrl?: string | null; className?: string }) {
  if (thumbnailUrl) return <img src={assetUrl(thumbnailUrl)} alt="" className={`w-full object-cover ${className}`} />;
  const theme = resolveTheme(raw);
  if (theme.preset === 'noor-e-nikah') return (
    <div className={`relative w-full overflow-hidden ${className}`} aria-hidden="true">
      <img src="/templates/noor-e-nikah/01_bride_and_groom_hero.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#082d25]/90 via-[#082d25]/15 to-black/5" />
      <div className="absolute inset-x-3 bottom-3 text-center text-white drop-shadow-md @md:inset-x-5 @md:bottom-5">
        <span className="text-[6px] uppercase tracking-[.28em] text-[#f2dba5] @md:text-[9px]">NIKAH · WALIMA</span>
        <p className="mt-1 text-[clamp(14px,4vw,27px)] leading-tight" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>Hana &amp; Zayd</p>
        <span className="text-[6px] tracking-[.16em] text-white/85 @md:text-[9px]">A FAMILY CELEBRATION · COLOMBO</span>
      </div>
      <span className="absolute left-3 top-3 rounded-full border border-[#ead19b]/70 bg-[#103d32]/65 px-2 py-1 text-[6px] tracking-[.16em] text-[#faecc8] @md:left-4 @md:top-4 @md:text-[8px]">EMERALD &amp; CHAMPAGNE</span>
    </div>
  );
  if (theme.preset === 'corporate-elegance') return (
    <div className={`site-root ce-thumb relative w-full overflow-hidden ${className}`} style={{ ...themeVars(theme), background: 'radial-gradient(110% 90% at 72% 32%, #263B61 0, #101B32 38%, #080D18 78%)' }} aria-hidden="true">
      <div className="ce-stage-fallback"><i /><i /><i /><b /></div>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
        <span className="ce-category-badge !mb-2 !min-h-0 !px-2 !py-1 !text-[5px]">LEADERSHIP FORUM</span>
        <span className="text-[6px] uppercase tracking-[.24em] text-white/65">Meridian Group presents</span>
        <span className="mt-1 max-w-[88%] text-[clamp(14px,4vw,25px)] font-semibold leading-tight text-white">Corporate Innovation Forum</span>
        <span className="mt-2 text-[6px] uppercase tracking-[.18em] text-[#E8D5AC]">10 June 2027 · Colombo</span>
      </div>
    </div>
  );
  if (theme.preset === 'nikah') return <NikahThumb theme={theme} className={className} />;
  if (theme.preset === 'seaside-promise') return <SeasideThumb theme={theme} className={className} />;
  if (theme.preset === 'muslim-engagement') return <MuslimEngagementThumb theme={theme} className={className} />;
  if (theme.preset === 'nikkah-bloom') return <NikkahBloomThumb theme={theme} className={className} />;
  if (theme.preset === 'birthday-bash') return <BirthdayBashThumb theme={theme} className={className} />;
  if (theme.preset === 'thirumanam') return <ThirumanamThumb theme={theme} className={className} />;
  if (theme.preset === 'eternal-vows') return <EternalVowsThumb theme={theme} className={className} />;
  const [title, sub] = SAMPLE[category ?? ''] ?? [name, 'You are invited'];
  const split = theme.heroLayout === 'split';
  const dark = theme.heroLayout === 'fullbleed';
  return (
    <div className={`site-root force-light relative w-full overflow-hidden ${className}`} style={{ ...themeVars(theme), background: dark ? `radial-gradient(120% 90% at 20% 10%, ${alpha(theme.accent, 0.6)}, transparent 60%), ${theme.primary}` : theme.background }} aria-hidden="true">
      <div className="absolute inset-0 origin-top-left scale-[0.5]" style={{ width: '200%', height: '200%' }}>
        <HeroDecor theme={theme} />
        <Particles theme={{ ...theme, animation: 'subtle' }} density={0.6} />
      </div>
      <div className={`relative flex h-full items-center px-5 ${split ? 'justify-between gap-3 text-left' : 'justify-center text-center'}`}>
        <div className={theme.heroLayout === 'framed' ? 'rounded-md px-4 py-3' : ''} style={theme.heroLayout === 'framed' ? { background: theme.surface, border: `1px solid ${alpha(theme.accent, 0.6)}` } : undefined}>
          <p className="mb-1 text-[8px] font-semibold uppercase tracking-[0.25em]" style={{ color: dark ? '#fff' : theme.accent }}>{sub}</p>
          <p style={{ fontFamily: fontStack(theme.headingFont), color: dark ? '#fff' : theme.primary, fontSize: isScript(theme.headingFont) ? 26 : 21, lineHeight: 1.1 }}>{title}</p>
        </div>
        {split && <div className="h-[70%] w-[38%] rounded-md" style={{ background: `linear-gradient(150deg, ${theme.primary}, ${alpha(theme.accent, 0.9)})` }} />}
      </div>
      {theme.heroLayout === 'arch' && <div className="absolute left-1/2 top-[8%] h-[30%] w-[22%] -translate-x-1/2 rounded-t-full" style={{ border: `1px solid ${alpha(theme.accent, 0.6)}`, borderBottom: 0 }} />}
    </div>
  );
}
