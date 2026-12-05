/**
 * Muslim Engagement — "Zahra & Rayyan" design (theme preset 'muslim-engagement').
 *
 * Ported 1:1 from the standalone engagement preview: carved ivory doors that swing open,
 * a 3D parallax mihrab hero with hanging lanterns, an unrolling invitation scroll,
 * flip-card ceremonies, an arched couple portrait, a coverflow gallery, "before you
 * arrive" notes, an RSVP arch and a Three.js lantern finale with a countdown.
 *
 * Driven by the platform's SitePayload, so the catalogue / admin template preview,
 * customer draft previews and the published link all render it. RSVPs go through the
 * public RSVP API (`onRsvp`). Selected by SiteRenderer when the theme preset is
 * 'muslim-engagement'.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import type { RsvpInput, SitePayload } from '../types';
import { IMG, MeContext, buildData } from './data';
import { ScrollProgress, sprinkle, useHeight, useReveal } from './motion';
import { FanousLantern } from './ornaments';
import { BeforeYouArrive, Ceremonies, Couple, Finale, Gallery, Hero, InviteCard, Rsvp, type MeSectionProps } from './sections';
import './muslim-engagement.css';

interface MuslimEngagementSiteProps {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

const SECTIONS: Record<string, ComponentType<MeSectionProps>> = {
  INTRO: InviteCard, SCHEDULE: Ceremonies, EVENT_DETAILS: Ceremonies, STORY: Couple, GALLERY: Gallery, DRESS_CODE: BeforeYouArrive, FOOTER: Finale,
};

export function MuslimEngagementSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: MuslimEngagementSiteProps) {
  const sectionOf = useCallback((type: string) => payload.sections.find((s) => s.type === type), [payload.sections]);
  const d = useMemo(() => buildData(payload, sectionOf), [payload, sectionOf]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const frameHeight = useHeight(scrollRef, embedded);
  const mainRef = useReveal<HTMLElement>([payload]);
  const [playing, setPlaying] = useState(false);

  const hasOpening = payload.sections.some((s) => s.type === 'OPENING') && payload.theme?.opening !== 'none';
  const alreadyOpened = !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [opened, setOpened] = useState(!showOpening || !hasOpening || alreadyOpened);
  // The doors stay on screen while they swing open (the hero animates behind them).
  const [doors, setDoors] = useState(!opened);

  // The full-page doors lock scrolling until they open.
  useEffect(() => {
    if (embedded || opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embedded, opened]);

  const scrollToId = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const scrollPastHero = () => {
    const hero = mainRef.current?.querySelector('.hero-stage');
    (hero?.nextElementSibling as HTMLElement | null)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    else { a.pause(); setPlaying(false); }
  };

  // Root sizing is inline: the scoped stylesheet only styles elements inside .me-root.
  const rootStyle = {
    '--me-vh': embedded ? `${frameHeight ?? 680}px` : '100svh',
    position: 'relative',
    ...(embedded ? { height: '100%', overflow: 'hidden' } : { minHeight: '100dvh' }),
  } as unknown as CSSProperties;
  const pos = embedded ? 'absolute' : 'fixed';

  const content = (
    <main
      ref={mainRef}
      onPointerDown={(e) => {
        if (!(e.target as HTMLElement).closest('a,button,input,textarea,label')) sprinkle(e.clientX, e.clientY, 10);
      }}
      className="mx-auto max-w-[440px] overflow-hidden shadow-[0_0_60px_rgba(90,60,10,.25)]"
      style={{ '--lace': `url(${IMG.lace})` } as CSSProperties}
    >
      {payload.sections.map((s) => {
        if (s.type === 'HERO') return <Hero key={s.id} opened={opened} onScrollNext={scrollPastHero} />;
        if (s.type === 'RSVP') return <Rsvp key={s.id} section={s} onRsvp={onRsvp} />;
        const Section = SECTIONS[s.type];
        return Section ? <Section key={s.id} section={s} /> : null;
      })}
    </main>
  );

  return (
    <MeContext.Provider value={{ d, payload, section: sectionOf, embedded, scrollToId }}>
      <div className="me-root" style={rootStyle} data-preset="muslim-engagement">
        {embedded ? <div ref={scrollRef} className="h-full overflow-x-hidden overflow-y-auto">{content}</div> : content}

        <ScrollProgress scrollRoot={scrollRef} embedded={embedded} />

        {d.musicSrc && (
          <>
            <audio ref={audioRef} src={d.musicSrc} loop preload="none" />
            <button
              type="button"
              onClick={toggleMusic}
              aria-label={playing ? 'Pause music' : 'Play music'}
              className={`${pos} bottom-4 right-4 z-40 grid h-11 w-11 place-items-center rounded-full gold-btn`}
            >
              {playing ? (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M9 18V6l10-2v12" stroke="currentColor" strokeWidth="1.5" fill="none" /><circle cx="7" cy="18" r="2.5" /><circle cx="17" cy="16" r="2.5" /></svg>
              )}
            </button>
          </>
        )}

        {doors && (
          <Doors
            embedded={embedded}
            initials={`${d.bride.name[0] ?? ''} & ${d.groom.name[0] ?? ''}`}
            dateLine={d.dateShort.toUpperCase()}
            onOpen={() => {
              setOpened(true);
              if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1');
              audioRef.current?.play().then(() => setPlaying(true)).catch(() => {});
            }}
            onGone={() => setDoors(false)}
          />
        )}
      </div>
    </MeContext.Provider>
  );
}

function DoorPanel({ side }: { side: 'l' | 'r' }) {
  return (
    <div
      className={`door door-${side} absolute top-0 h-full w-1/2 ${side === 'l' ? 'left-0 origin-left' : 'right-0 origin-right'}`}
      style={{
        background: 'repeating-linear-gradient(90deg, rgba(120,90,40,.05) 0 2px, transparent 2px 22px), linear-gradient(180deg,#fbf6ec,#efe4cf 60%,#e4d5b8)',
        boxShadow: side === 'l' ? 'inset -6px 0 14px rgba(120,90,40,.3)' : 'inset 6px 0 14px rgba(120,90,40,.3)',
      }}
    >
      <div className="absolute inset-4 grid grid-rows-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="relative rounded-sm border-2 border-[#c9a24a]/70" style={{ boxShadow: 'inset 0 0 0 4px rgba(0,0,0,.25)' }}>
            <div className="absolute inset-0 grid grid-cols-3 place-items-center">
              {Array.from({ length: 6 }).map((__, k) => (
                <span key={k} className="h-2.5 w-2.5 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%,#fff2bf,#c9a24a 50%,#7a5a1a)' }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <span className={`absolute top-1/2 h-9 w-9 -translate-y-1/2 rounded-full border-[3px] border-[#e8cf8a] ${side === 'l' ? 'right-3' : 'left-3'}`} />
    </div>
  );
}

/** Carved ivory double doors under a gold arch and garland; tap the monogram seal to open. */
function Doors({ embedded, initials, dateLine, onOpen, onGone }: { embedded: boolean; initials: string; dateLine: string; onOpen: () => void; onGone: () => void }) {
  const [opening, setOpening] = useState(false);
  const open = () => {
    if (opening) return;
    setOpening(true);
    onOpen();
    setTimeout(onGone, 2300);
  };
  return (
    <div className={`${embedded ? 'absolute' : 'fixed'} inset-0 z-50 flex justify-center bg-deep transition-opacity duration-700 ${opening ? 'doors-open' : ''}`} style={{ opacity: 1 }}>
      <div className="relative h-full w-full max-w-[440px] overflow-hidden">
        <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 50% at 50% 50%, #ffe9b0, var(--base) 75%)' }} />
        <DoorPanel side="l" />
        <DoorPanel side="r" />
        <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[34%] w-full" aria-hidden="true">
          <path d="M0 0 H400 V300 C400 150 260 140 200 20 C140 140 0 150 0 300 Z" fill="#f3ead9" />
          <path d="M6 300 C6 160 140 150 200 30 C260 150 394 160 394 300" fill="none" stroke="#d9b766" strokeWidth="5" />
          <path d="M18 300 C18 170 150 162 200 50 C250 162 382 170 382 300" fill="none" stroke="#d9b766" strokeWidth="1.5" strokeDasharray="2 6" />
        </svg>
        <img src={IMG.garland} alt="" className="absolute inset-x-0 top-0 z-10 w-full" />
        <button
          type="button"
          onClick={open}
          className={`absolute inset-0 z-20 flex flex-col items-center justify-center transition-opacity duration-500 ${opening ? 'pointer-events-none opacity-0' : ''}`}
          aria-label="Open the invitation"
        >
          <div className="rounded-full p-[3px] shadow-2xl" style={{ background: 'linear-gradient(180deg,#f3d98a,#9a7425)' }}>
            <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full bg-[#fbf6ec] text-center">
              <span lang="ar" className="font-arabic text-base leading-none text-[#8a6424]">بسم الله</span>
              <span className="foil font-script text-[44px] leading-none">{initials}</span>
              {dateLine && <span className="mt-1 font-display text-[9px] font-semibold tracking-[.3em] text-[#7a5a1e]">{dateLine}</span>}
            </div>
          </div>
          <span className="mt-6 rounded-full border border-[#b8913f] bg-[#fbf6ec]/90 px-5 py-2 font-display text-[11px] font-semibold tracking-[.35em] text-[#5c4422] shadow-md">TAP TO OPEN</span>
        </button>
        <FanousLantern className="absolute bottom-3 left-2 z-10 w-12" />
        <FanousLantern className="absolute bottom-3 right-2 z-10 w-12" />
      </div>
    </div>
  );
}
