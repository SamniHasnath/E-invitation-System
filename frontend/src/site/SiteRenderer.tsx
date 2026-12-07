import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './site.css';
import type { RsvpInput, SitePayload } from './types';
import { SiteContext, useReduced } from './SiteContext';
import { interpolate, monogram, resolveTheme, themeVars } from './theme';
import { Opening } from './Opening';
import {
  ContactSection, CountdownSection, FaqSection, DressCodeSection, EventDetailsSection, FooterSection, GallerySection, GiftsSection, HeroSection, IntroSection,
  LocationSection, ScheduleSection, SpeakersSection, SponsorsSection, StorySection, type SectionProps,
} from './sections';
import { RsvpSection } from './RsvpSection';
import { NikahSite } from './nikah/NikahSite';
import { SeasidePromiseSite } from './seaside-promise/SeasidePromiseSite';
import { MuslimEngagementSite } from './muslim-engagement/MuslimEngagementSite';
import { NikkahBloomSite } from './nikkah-bloom/NikkahBloomSite';
import { BirthdayBashSite } from './birthday-bash/BirthdayBashSite';
import { ThirumanamSite } from './thirumanam/ThirumanamSite';
import { EternalVowsSite } from './eternal-vows/EternalVowsSite';

const SECTIONS: Record<string, ComponentType<SectionProps>> = {
  HERO: HeroSection, INTRO: IntroSection, COUNTDOWN: CountdownSection, STORY: StorySection, GALLERY: GallerySection,
  EVENT_DETAILS: EventDetailsSection, SCHEDULE: ScheduleSection, SPEAKERS: SpeakersSection, LOCATION: LocationSection,
  DRESS_CODE: DressCodeSection, SPONSORS: SponsorsSection, GIFTS: GiftsSection, RSVP: RsvpSection, FAQ: FaqSection, CONTACT: ContactSection, FOOTER: FooterSection,
};
const NAV_TYPES = new Set(['STORY', 'EVENT_DETAILS', 'SCHEDULE', 'SPEAKERS', 'GALLERY', 'SPONSORS', 'LOCATION', 'RSVP']);
const NAV_LABEL: Record<string, string> = { STORY: 'Story', EVENT_DETAILS: 'Details', SCHEDULE: 'Schedule', SPEAKERS: 'Speakers', GALLERY: 'Gallery', SPONSORS: 'Partners', LOCATION: 'Location', RSVP: 'RSVP' };

interface SiteRendererProps {
  payload: SitePayload;
  /** Render inside a scrolling frame (previews) instead of the full window. */
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  /** Remembers a finished opening per browser session (public site). */
  openingStorageKey?: string;
  showOpening?: boolean;
}

/**
 * The reusable invitation website renderer. Every template, every customer
 * invitation and every preview is this one component fed a different payload.
 */
export function SiteRenderer(props: SiteRendererProps) {
  // Designs with their own complete layout; everything else uses the section renderer below.
  if (props.payload.theme?.preset === 'nikah') return <NikahSite {...props} />;
  if (props.payload.theme?.preset === 'seaside-promise') return <SeasidePromiseSite {...props} />;
  if (props.payload.theme?.preset === 'muslim-engagement') return <MuslimEngagementSite {...props} />;
  if (props.payload.theme?.preset === 'nikkah-bloom') return <NikkahBloomSite {...props} />;
  if (props.payload.theme?.preset === 'birthday-bash') return <BirthdayBashSite {...props} />;
  if (props.payload.theme?.preset === 'thirumanam') return <ThirumanamSite {...props} />;
  if (props.payload.theme?.preset === 'eternal-vows') return <EternalVowsSite {...props} />;
  return <StandardSite {...props} />;
}

function StandardSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: SiteRendererProps) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const values = payload.values;
  const reduceMotion = useReduced();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(0);
  const [menu, setMenu] = useState(false);

  const openingSection = payload.sections.find((s) => s.type === 'OPENING');
  const alreadyOpened = !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [opened, setOpened] = useState(!showOpening || !openingSection || theme.opening === 'none' || alreadyOpened);

  useEffect(() => {
    const el = embedded ? scrollRef.current : null;
    const onScroll = () => {
      const top = el ? el.scrollTop : window.scrollY;
      const height = el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(height > 0 ? top / height : 0);
    };
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, [embedded]);

  // Lock page scroll while the full-page opening is showing.
  useEffect(() => {
    if (embedded || opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embedded, opened]);

  const navItems = payload.sections.filter((s) => NAV_TYPES.has(s.type)).map((s) => ({ id: s.id, label: NAV_LABEL[s.type] }));
  const rsvpSection = payload.sections.find((s) => s.type === 'RSVP');
  const pastHero = scrolled > 0.08;

  const go = (id: string) => {
    setMenu(false);
    const target = (scrollRef.current ?? document).querySelector(`#s-${CSS.escape(id)}`);
    target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const content = (
    <>
      <div className="pointer-events-none sticky top-0 z-40 h-[3px] w-full" aria-hidden="true">
        <div className="h-full origin-left" style={{ background: theme.accent, transform: `scaleX(${scrolled})` }} />
      </div>
      {navItems.length > 2 && (
        <nav className="sticky top-[3px] z-30 -mb-[60px] h-[57px] px-4 transition-colors duration-300 @2xl:px-8" style={{ background: pastHero ? `color-mix(in srgb, ${theme.background} 88%, transparent)` : 'transparent', backdropFilter: pastHero ? 'blur(10px)' : undefined, borderBottom: pastHero ? `1px solid color-mix(in srgb, ${theme.accent} 25%, transparent)` : '1px solid transparent' }} aria-label="Invitation sections">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between">
            <button type="button" onClick={() => (scrollRef.current ? scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' }) : window.scrollTo({ top: 0, behavior: 'smooth' }))} className="flex h-9 w-9 items-center justify-center rounded-full text-sm" style={{ border: `1px solid ${theme.accent}`, color: theme.primary, fontFamily: 'var(--s-heading)', opacity: pastHero ? 1 : 0, transition: 'opacity .3s' }} aria-label="Back to top">
              {monogram(values)}
            </button>
            <ul className="hidden items-center gap-6 @2xl:flex">
              {navItems.map((n) => (
                <li key={n.id}><button type="button" onClick={() => go(n.id)} className="text-[12px] font-semibold uppercase tracking-[0.2em] transition-opacity hover:opacity-70" style={{ color: 'var(--s-text)' }}>{n.label}</button></li>
              ))}
            </ul>
            <button type="button" onClick={() => setMenu((m) => !m)} className="flex h-9 w-9 items-center justify-center rounded-full @2xl:hidden" style={{ background: `color-mix(in srgb, ${theme.surface} 85%, transparent)`, color: theme.primary }} aria-expanded={menu} aria-label="Menu">
              {menu ? '✕' : '☰'}
            </button>
          </div>
          <AnimatePresence>
            {menu && (
              <motion.ul initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute inset-x-3 top-[58px] rounded-2xl p-2 shadow-xl @2xl:hidden" style={{ background: theme.surface }}>
                {navItems.map((n) => (
                  <li key={n.id}><button type="button" onClick={() => go(n.id)} className="w-full rounded-xl px-4 py-3 text-left text-sm font-semibold" style={{ color: 'var(--s-text)' }}>{n.label}</button></li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </nav>
      )}
      <main>
        {payload.sections.map((s, i) => {
          const Section = SECTIONS[s.type];
          return Section ? <Section key={s.id} section={s} index={i} /> : null;
        })}
      </main>
    </>
  );

  return (
    <SiteContext.Provider value={{ payload, theme, values, scrollRoot: embedded ? scrollRef : null, reduceMotion, onRsvp, ready: opened }}>
      <div className={`site-root relative ${embedded ? 'h-full overflow-hidden' : 'min-h-dvh'}`} style={themeVars(theme)} data-preset={theme.preset}>
        {embedded ? <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden">{content}</div> : content}

        {rsvpSection && payload.rsvp.open && opened && (
          <AnimatePresence>
            {pastHero && scrolled < 0.9 && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                onClick={() => go(rsvpSection.id)}
                className={`${embedded ? 'absolute' : 'fixed'} bottom-5 right-5 z-30 s-btn`}
              >
                RSVP
              </motion.button>
            )}
          </AnimatePresence>
        )}

        {!opened && openingSection && (
          <Opening
            theme={theme}
            title={interpolate(openingSection.title, values) || String(values.hostNames ?? values.title ?? 'You are invited')}
            subtitle={interpolate(openingSection.subtitle, values) || 'You are invited'}
            monogram={monogram(values)}
            guestName={payload.guest?.name}
            embedded={embedded}
            reduceMotion={reduceMotion}
            onDone={() => {
              setOpened(true);
              if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1');
            }}
          />
        )}
      </div>
    </SiteContext.Provider>
  );
}
