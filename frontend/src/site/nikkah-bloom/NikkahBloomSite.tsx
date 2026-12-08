/**
 * Nikkah Bloom — a 3D, animated Nikkah ceremony website (theme preset 'nikkah-bloom').
 *
 * The invitation from the reference artwork brought to life: sheer curtains part on a
 * dusk scene, the ivory mihrab card rises and tilts in 3D, roses bloom, lanterns swing,
 * Three.js sky-lanterns and petals drift past a mosque skyline. Below the card: verse,
 * story, details, programme, a 3D gallery ring, venue, dress code, countdown, RSVP,
 * gifts, contact and a "day of prayers" footer.
 *
 * Driven by the platform's SitePayload, so template previews, customer drafts and the
 * public link all render it; RSVPs go through `onRsvp`. Selected by SiteRenderer when
 * the theme preset is 'nikkah-bloom'.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';
import { resolveTheme, str } from '../theme';
import { WeddingMusicPlayer } from '../shared/WeddingMusicPlayer';
import type { RsvpInput, SitePayload } from '../types';
import { NbContext, buildData } from './data';
import { Curtain, HangingLantern, RoseSpray, SPRAY_SMALL } from './art';
import { Hero } from './Hero';
import { petalBurst, useHeight, useReveal } from './motion';
import {
  ContactSection, CountdownSection, DetailsSection, DressSection, FooterSection, GallerySection, GiftsSection,
  RsvpSection, ScheduleSection, StorySection, VenueSection, VerseSection, type NbSectionProps,
} from './sections';
import './nikkah-bloom.css';

interface NikkahBloomSiteProps {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

const SECTIONS: Record<string, ComponentType<NbSectionProps>> = {
  INTRO: VerseSection, STORY: StorySection, EVENT_DETAILS: DetailsSection, SCHEDULE: ScheduleSection, GALLERY: GallerySection,
  LOCATION: VenueSection, DRESS_CODE: DressSection, COUNTDOWN: CountdownSection, GIFTS: GiftsSection, CONTACT: ContactSection, FOOTER: FooterSection,
};

export function NikkahBloomSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: NikkahBloomSiteProps) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const d = useMemo(() => buildData(payload), [payload]);
  const calm = !!useReducedMotion() || theme.animation === 'none';
  const scrollRef = useRef<HTMLDivElement>(null);
  const frameHeight = useHeight(scrollRef, embedded);
  const mainRef = useReveal<HTMLElement>([payload]);
  const [pastHero, setPastHero] = useState(false);

  const hasOpening = payload.sections.some((s) => s.type === 'OPENING') && theme.opening !== 'none';
  const alreadyOpened = !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [opened, setOpened] = useState(!showOpening || !hasOpening || alreadyOpened);
  const [curtains, setCurtains] = useState(!opened);

  useEffect(() => {
    if (embedded || opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embedded, opened]);

  useEffect(() => {
    const el = embedded ? scrollRef.current : null;
    const target: HTMLElement | Window = el ?? window;
    const onScroll = () => {
      const y = el ? el.scrollTop : scrollY;
      const h = el ? el.clientHeight : innerHeight;
      setPastHero(y > h * 0.9);
    };
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, [embedded]);

  const scrollTo = (selector: string) => mainRef.current?.querySelector(selector)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  const scrollPastHero = () => (mainRef.current?.firstElementChild?.nextElementSibling as HTMLElement | null)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });

  const rootStyle = {
    '--nb-rose': theme.primary,
    '--nb-gold': theme.accent,
    '--nb-ivory': theme.background,
    '--nb-surface': theme.surface,
    '--nb-ink': theme.text,
    '--nb-vh': embedded ? `${frameHeight ?? 700}px` : '100svh',
    position: 'relative',
    ...(embedded ? { height: '100%', overflow: 'hidden' } : { minHeight: '100dvh' }),
  } as unknown as CSSProperties;

  const content = (
    <main
      ref={mainRef}
      onPointerDown={(e) => {
        if (!calm && !(e.target as HTMLElement).closest('a,button,input,textarea,select,label,iframe')) petalBurst(e.clientX, e.clientY, 9, theme.primary);
      }}
    >
      {payload.sections.map((s) => {
        if (s.type === 'OPENING') return null;
        if (s.type === 'HERO') return <Hero key={s.id} section={s} opened={opened} onScrollNext={scrollPastHero} />;
        if (s.type === 'RSVP') return <RsvpSection key={s.id} section={s} onRsvp={onRsvp} />;
        const Section = SECTIONS[s.type];
        return Section ? <Section key={s.id} section={s} /> : null;
      })}
    </main>
  );

  return (
    <NbContext.Provider value={{ d, payload, values: payload.values, embedded, calm, rose: theme.primary }}>
      <div className={`nb-root ${calm ? 'nb-calm' : ''}`} style={rootStyle} data-preset="nikkah-bloom">
        {embedded ? <div ref={scrollRef} className="h-full overflow-x-hidden overflow-y-auto">{content}</div> : content}
        {!embedded && (
          <WeddingMusicPlayer
            musicUrl={str(payload.values.musicUrl)}
            style="sufi-strings"
            accentColor={theme.accent}
          />
        )}

        {payload.sections.some((s) => s.type === 'RSVP') && payload.rsvp.open && opened && pastHero && (
          <button type="button" onClick={() => scrollTo('[data-nb="rsvp"]')} className={`nb-btn ${embedded ? 'absolute' : 'fixed'} right-4 bottom-4 z-40`}>
            RSVP
          </button>
        )}

        {curtains && (
          <Opening
            embedded={embedded}
            initials={d.initials}
            names={d.pair}
            title={d.ceremonyTitle}
            onOpen={() => {
              setOpened(true);
              if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1');
            }}
            onGone={() => setCurtains(false)}
          />
        )}
      </div>
    </NbContext.Provider>
  );
}

/** Sheer curtains drawn over the dusk scene, with a gold seal; tap to part them. */
function Opening({ embedded, initials, names, title, onOpen, onGone }: { embedded: boolean; initials: string; names: string; title: string; onOpen: () => void; onGone: () => void }) {
  const [open, setOpen] = useState(false);
  const start = () => {
    if (open) return;
    setOpen(true);
    onOpen();
    setTimeout(onGone, 2400);
  };
  return (
    <div className={`nb-opening ${open ? 'open' : ''} ${embedded ? 'absolute' : 'fixed'} inset-0 z-50 overflow-hidden [perspective:1200px]`} role="dialog" aria-label="Invitation cover">
      <div className="nb-sky absolute inset-0" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 45% at 50% 55%, rgb(255 228 196 / .65), transparent 70%)' }} />
      <div className="nb-open-curtain absolute inset-y-0 left-0 w-[52%]">
        <Curtain className="h-full w-full" tieAt={0.92} />
        <div className="absolute inset-0 bg-linear-to-r from-[#fff7ee]/70 to-[#fff7ee]/30" />
      </div>
      <div className="nb-open-curtain nb-right absolute inset-y-0 right-0 w-[52%]">
        <Curtain className="h-full w-full" flip tieAt={0.92} />
        <div className="absolute inset-0 bg-linear-to-l from-[#fff7ee]/70 to-[#fff7ee]/30" />
      </div>
      <div className="absolute inset-x-0 top-0 flex justify-between px-[6%]">
        <HangingLantern className="w-[14%] max-w-[90px]" chain={90} />
        <HangingLantern className="w-[14%] max-w-[90px]" chain={50} delay={-2.2} />
      </div>
      <button type="button" onClick={start} className="nb-seal absolute inset-0 flex flex-col items-center justify-center" aria-label="Open the invitation">
        <span className="relative grid h-44 w-44 place-items-center rounded-full bg-[#fffaf3] ring-4 ring-(--nb-gold-light) nb-seal-pulse">
          <span className="absolute inset-2 rounded-full ring-1 ring-(--nb-gold)" />
          <RoseSpray spray={SPRAY_SMALL} viewBox="0 0 80 70" className="absolute -top-6 -left-6 w-20" />
          <span className="flex flex-col items-center">
            <span lang="ar" className="nb-arabic text-lg leading-none text-(--nb-gold-dark)">بسم الله</span>
            <span className="nb-script nb-foil mt-1 text-[46px] leading-none">{initials.split('').join(' & ')}</span>
            <span className="nb-caps mt-1 text-[9px] font-semibold text-(--nb-rose)">{title}</span>
          </span>
        </span>
        <span className="nb-script nb-rose-foil mt-6 text-[44px] leading-tight">{names}</span>
        <span className="nb-caps mt-3 rounded-full bg-[#fffaf3]/90 px-5 py-2 text-[11px] font-semibold text-(--nb-gold-dark) shadow-md">Tap to open</span>
      </button>
    </div>
  );
}
