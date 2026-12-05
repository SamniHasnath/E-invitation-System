import { assetUrl } from '../../services/api/domain';
import { HeroDecor, Particles } from '../../site/Decorations';
import { alpha, fontStack, isScript, resolveTheme, themeVars } from '../../site/theme';
import type { SiteTheme } from '../../site/types';
import '../../site/site.css';
import { NikahThumb } from '../../site/nikah/NikahThumb';
import { SeasideThumb } from '../../site/seaside-promise/SeasideThumb';
import { MuslimEngagementThumb } from '../../site/muslim-engagement/MuslimEngagementThumb';
import { NikkahBloomThumb } from '../../site/nikkah-bloom/NikkahBloomThumb';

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
  if (theme.preset === 'nikah') return <NikahThumb theme={theme} className={className} />;
  if (theme.preset === 'seaside-promise') return <SeasideThumb theme={theme} className={className} />;
  if (theme.preset === 'muslim-engagement') return <MuslimEngagementThumb theme={theme} className={className} />;
  if (theme.preset === 'nikkah-bloom') return <NikkahBloomThumb theme={theme} className={className} />;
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
