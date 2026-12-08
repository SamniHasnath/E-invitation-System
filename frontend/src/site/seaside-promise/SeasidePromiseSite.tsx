/**
 * Seaside Promise — a luxury 3D beach wedding website (theme preset 'seaside-promise').
 *
 * Driven entirely by the platform's SitePayload (template sections + invitation values),
 * so it works for the catalogue / admin template preview, customer draft previews and
 * the published public link. RSVPs go through the existing public RSVP API (`onRsvp`).
 * Selected by SiteRenderer when the theme preset is 'seaside-promise'.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SiteContext, useReduced } from '../SiteContext';
import { isScript, longDate, resolveTheme, str } from '../theme';
import { WeddingMusicPlayer } from '../shared/WeddingMusicPlayer';
import type { RsvpInput, SitePayload } from '../types';
import { useHeight } from './animations/hooks';
import { SeasideContext } from './components/context';
import { coupleNames, initialsOf } from './components/data';
import { Envelope } from './components/Envelope';
import { Hero } from './components/Hero';
import {
  CountdownSection, EventsSection, FaqSection, FooterSection, GallerySection, GuestInfoSection, InvitationSection,
  RsvpSection, StorySection, VenueSection, type SectionProps,
} from './components/sections';
import './seaside-promise.css';

interface SeasidePromiseSiteProps {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

const SECTIONS: Record<string, React.ComponentType<SectionProps>> = {
  INTRO: InvitationSection, STORY: StorySection, SCHEDULE: EventsSection, EVENT_DETAILS: EventsSection, DRESS_CODE: GuestInfoSection,
  GALLERY: GallerySection, LOCATION: VenueSection, COUNTDOWN: CountdownSection, RSVP: RsvpSection, FAQ: FaqSection, FOOTER: FooterSection,
};
const NAV: [string, string][] = [['STORY', 'Story'], ['EVENTS', 'Events'], ['LOCATION', 'Venue'], ['GALLERY', 'Gallery'], ['RSVP', 'RSVP']];

export function SeasidePromiseSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: SeasidePromiseSiteProps) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const values = payload.values;
  const reduce = useReduced();
  const calm = reduce || theme.animation === 'none';
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const frameHeight = useHeight(scrollRef, embedded);
  const [scrolled, setScrolled] = useState(0);
  const [menu, setMenu] = useState(false);

  const opening = payload.sections.find((s) => s.type === 'OPENING');
  const alreadyOpened = !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [opened, setOpened] = useState(!showOpening || !opening || theme.opening === 'none' || alreadyOpened);

  const hero = payload.sections.find((s) => s.type === 'HERO');
  const { bride, groom, both } = coupleNames(values, hero?.title);
  const date = str(values.eventDate);

  // Lock page scroll while the full-page envelope is showing.
  useEffect(() => {
    if (embedded || opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embedded, opened]);

  useEffect(() => {
    const el = embedded ? scrollRef.current : null;
    let frame = 0;
    const update = () => { frame = 0; setScrolled(el ? el.scrollTop : window.scrollY); };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => { target.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, [embedded]);

  const scrollToType = (type: string) => {
    setMenu(false);
    (rootRef.current ?? document).querySelector(`[data-sp="${type}"]`)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  const toTop = () => (scrollRef.current ? scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' }) : window.scrollTo({ top: 0, behavior: 'smooth' }));

  const present = new Set(payload.sections.map((s) => (s.type === 'SCHEDULE' || s.type === 'EVENT_DETAILS' ? 'EVENTS' : s.type)));
  const nav = NAV.filter(([t]) => present.has(t));
  const viewport = embedded ? (frameHeight ?? 600) : (typeof window !== 'undefined' ? window.innerHeight : 800);
  const pastHero = scrolled > viewport * 0.85;

  const vars = {
    '--sp-teal': theme.primary,
    '--sp-gold': theme.accent,
    '--sp-pearl': theme.background,
    '--sp-surface': theme.surface,
    '--sp-ink': theme.text,
    '--sp-script': `'${isScript(theme.headingFont) ? theme.headingFont : 'Great Vibes'}', cursive`,
  } as CSSProperties;

  const content = (
    <>
      <header
        className="sticky top-0 z-40 -mb-16 h-16 transition-[background,box-shadow] duration-500"
        style={{ background: pastHero || menu ? 'color-mix(in srgb, var(--sp-pearl) 92%, transparent)' : 'transparent', backdropFilter: pastHero ? 'blur(12px)' : undefined, boxShadow: pastHero ? '0 1px 0 var(--sp-line)' : undefined }}
      >
        <nav className="mx-auto flex h-full max-w-6xl items-center justify-between px-5 @3xl:px-10" aria-label="Invitation sections">
          <button type="button" onClick={toTop} className="sp-script text-3xl transition-colors" style={{ color: pastHero || menu ? 'var(--sp-teal)' : '#fff' }} aria-label="Back to top">
            {initialsOf(bride, groom).split('').join(' & ')}
          </button>
          {nav.length > 1 && (
            <>
              <ul className="hidden items-center gap-8 @3xl:flex">
                {nav.map(([t, label]) => (
                  <li key={t}><button type="button" onClick={() => scrollToType(t)} className="sp-nav-link" style={{ color: pastHero ? 'var(--sp-teal)' : '#fff' }}>{label}</button></li>
                ))}
              </ul>
              <button type="button" onClick={() => setMenu((m) => !m)} className="flex h-10 w-10 items-center justify-center @3xl:hidden" style={{ color: pastHero || menu ? 'var(--sp-teal)' : '#fff' }} aria-label="Menu" aria-expanded={menu}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">{menu ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 8h16M4 16h16" />}</svg>
              </button>
            </>
          )}
        </nav>
        <AnimatePresence>
          {menu && (
            <motion.ul initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute inset-x-0 top-16 space-y-1 px-5 pb-6 @3xl:hidden" style={{ background: 'color-mix(in srgb, var(--sp-pearl) 96%, transparent)' }}>
              {nav.map(([t, label]) => (
                <li key={t}><button type="button" onClick={() => scrollToType(t)} className="sp-nav-link w-full py-3 text-left" style={{ color: 'var(--sp-teal)' }}>{label}</button></li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </header>

      <main>
        {!embedded && (
          <WeddingMusicPlayer
            musicUrl={str(values.musicUrl)}
            style="piano-harp"
            accentColor={theme.accent}
          />
        )}
        {payload.sections.map((s) => {
          if (s.type === 'HERO') return <Hero key={s.id} section={s} height={embedded ? frameHeight : null} onScrollTo={scrollToType} />;
          const Section = SECTIONS[s.type];
          return Section ? <Section key={s.id} section={s} /> : null;
        })}
      </main>
    </>
  );

  return (
    <SiteContext.Provider value={{ payload, theme, values, scrollRoot: embedded ? scrollRef : null, reduceMotion: calm, onRsvp, ready: opened }}>
      <SeasideContext.Provider value={{ overlayRoot: rootRef, embedded, scrollToType }}>
        <div ref={rootRef} className={`sp-root relative ${embedded ? 'h-full overflow-hidden' : 'min-h-dvh'} ${calm ? 'sp-calm' : ''}`} style={vars} data-preset="seaside-promise">
          {embedded ? <div ref={scrollRef} className="h-full overflow-x-hidden overflow-y-auto">{content}</div> : content}

          {payload.sections.some((s) => s.type === 'RSVP') && payload.rsvp.open && opened && (
            <AnimatePresence>
              {pastHero && (
                <motion.button type="button" onClick={() => scrollToType('RSVP')} className={`sp-btn sp-btn-gold ${embedded ? 'absolute' : 'fixed'} right-5 bottom-5 z-30 shadow-lg`}
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
                  RSVP
                </motion.button>
              )}
            </AnimatePresence>
          )}

          {!opened && (
            <Envelope
              initials={initialsOf(bride, groom)}
              names={both || str(values.title) || 'Our wedding'}
              dateLine={date ? longDate(date) : ''}
              guestName={payload.guest?.name}
              embedded={embedded}
              calm={calm}
              onDone={() => {
                setOpened(true);
                if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1');
              }}
            />
          )}
        </div>
      </SeasideContext.Provider>
    </SiteContext.Provider>
  );
}
