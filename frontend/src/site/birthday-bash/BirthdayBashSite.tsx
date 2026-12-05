/**
 * Birthday Bash: a 3D, interactive birthday website (theme preset 'birthday-bash').
 *
 * One design, three looks chosen by the template's palette (see `moodOf`): Pastel Party,
 * Midnight Neon and Golden Milestone. An envelope greets the guest by name and opens;
 * a Three.js cake carries one candle per year (hold the button to blow them out); then
 * the hosts' letter, a flip countdown, details with a 3D map pin, the party plan, a
 * polaroid wall, a record player, a wishes wall, gifts and a personal RSVP.
 *
 * Driven by the platform's SitePayload, so template previews, customer drafts and the
 * public link all render it; RSVPs go through `onRsvp`.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';
import { fontStack, resolveTheme } from '../theme';
import type { RsvpInput, SitePayload } from '../types';
import { BbContext, buildData, greetingName, moodOf } from './data';
import { useHeight, useReveal } from './motion';
import {
  CountdownSection, DetailsSection, FooterSection, GallerySection, GiftsSection, Hero, LetterSection, MusicSection,
  RsvpSection, ScheduleSection, WishesSection, type BbSectionProps,
} from './sections';
import './birthday-bash.css';

interface BirthdayBashSiteProps {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

const SECTIONS: Record<string, ComponentType<BbSectionProps>> = {
  INTRO: LetterSection, STORY: LetterSection, COUNTDOWN: CountdownSection, EVENT_DETAILS: DetailsSection, SCHEDULE: ScheduleSection,
  GALLERY: GallerySection, MUSIC: MusicSection, WISHES: WishesSection, GIFTS: GiftsSection, FOOTER: FooterSection,
};

export function BirthdayBashSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: BirthdayBashSiteProps) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const d = useMemo(() => buildData(payload), [payload]);
  const mood = moodOf(theme);
  const calm = !!useReducedMotion() || theme.animation === 'none';
  const scrollRef = useRef<HTMLDivElement>(null);
  const frameHeight = useHeight(scrollRef, embedded);
  const mainRef = useReveal<HTMLElement>([payload]);
  const [pastHero, setPastHero] = useState(false);

  const hasOpening = payload.sections.some((s) => s.type === 'OPENING') && theme.opening !== 'none';
  const alreadyOpened = !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [opened, setOpened] = useState(!showOpening || !hasOpening || alreadyOpened);
  const [cover, setCover] = useState(!opened);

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

  // a single section seen twice (e.g. INTRO and STORY both mapping to the letter) shows once
  const seen = new Set<ComponentType<BbSectionProps>>();
  const rootStyle = {
    '--bb-primary': theme.primary,
    '--bb-accent': theme.accent,
    '--bb-bg': theme.background,
    '--bb-surface': theme.surface,
    '--bb-ink': theme.text,
    '--bb-head': fontStack(theme.headingFont),
    '--bb-body': fontStack(theme.bodyFont),
    '--bb-vh': embedded ? `${frameHeight ?? 700}px` : '100svh',
    position: 'relative',
    ...(embedded ? { height: '100%', overflow: 'hidden' } : { minHeight: '100dvh' }),
  } as unknown as CSSProperties;

  const content = (
    <main ref={mainRef}>
      {payload.sections.map((s) => {
        if (s.type === 'OPENING') return null;
        if (s.type === 'HERO') return <Hero key={s.id} section={s} opened={opened} />;
        if (s.type === 'RSVP') return <RsvpSection key={s.id} section={s} onRsvp={onRsvp} />;
        const Section = SECTIONS[s.type];
        if (!Section || seen.has(Section)) return null;
        seen.add(Section);
        return <Section key={s.id} section={s} />;
      })}
    </main>
  );

  return (
    <BbContext.Provider value={{ d, payload, values: payload.values, mood, calm, embedded, colors: { primary: theme.primary, accent: theme.accent } }}>
      <div className={`bb-root bb-${mood} ${calm ? 'bb-calm' : ''}`} style={rootStyle} data-preset="birthday-bash" data-mood={mood}>
        {embedded ? <div ref={scrollRef} className="h-full overflow-x-hidden overflow-y-auto">{content}</div> : content}

        {payload.sections.some((s) => s.type === 'RSVP') && payload.rsvp.open && opened && pastHero && (
          <button
            type="button"
            onClick={() => mainRef.current?.querySelector('[data-bb="rsvp"]')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })}
            className={`bb-btn ${embedded ? 'absolute' : 'fixed'} right-4 bottom-4 z-40 shadow-lg`}
          >
            RSVP
          </button>
        )}

        {cover && (
          <Envelope
            embedded={embedded}
            guest={greetingName(payload)}
            title={`${d.name}’s ${d.ageWord ? `${d.ageWord} ` : ''}birthday`}
            prompt={payload.sections.find((s) => s.type === 'OPENING')?.subtitle || 'Tap the envelope to open'}
            calm={calm}
            onOpen={() => {
              setOpened(true);
              if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1');
            }}
            onGone={() => setCover(false)}
          />
        )}
      </div>
    </BbContext.Provider>
  );
}

/** The envelope: greets the guest by name, the flap opens and the card slides out. */
function Envelope({ embedded, guest, title, prompt, calm, onOpen, onGone }: { embedded: boolean; guest: string; title: string; prompt: string; calm: boolean; onOpen: () => void; onGone: () => void }) {
  const [open, setOpen] = useState(false);
  const start = () => {
    if (open) return;
    setOpen(true);
    onOpen();
    setTimeout(onGone, calm ? 50 : 2300);
  };
  return (
    <div className={`bb-envelope-screen ${open ? 'open' : ''} ${embedded ? 'absolute' : 'fixed'} inset-0 z-50`} role="dialog" aria-label="Invitation envelope">
      <div className="bb-hero-bg" aria-hidden="true" />
      <button type="button" className="bb-envelope" onClick={start} aria-label="Open the invitation">
        <span className="bb-env-back" aria-hidden="true" />
        <span className="bb-env-card">
          <span className="bb-env-card-kicker">You’re invited</span>
          <span className="bb-env-card-title">{title}</span>
        </span>
        <span className="bb-env-front" aria-hidden="true" />
        <span className="bb-env-flap" aria-hidden="true" />
        <span className="bb-env-seal" aria-hidden="true">★</span>
        <span className="bb-env-to">
          <span className="bb-env-to-line">{guest ? <>Dear <strong>{guest}</strong>,</> : 'Dear friend,'}</span>
          <small>something special is inside</small>
        </span>
      </button>
      <p className="bb-env-prompt">{prompt}</p>
    </div>
  );
}
