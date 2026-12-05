/**
 * Thirumanam: a Tamil Hindu wedding website in ivory and gold (theme preset 'thirumanam').
 *
 * An envelope sealed with "உ" greets the guest by name and opens on a temple arch with the
 * couple's photo, a swaying toran of mango leaves and marigolds, Ganesha, brass lamps and
 * falling petals, all with pointer / phone-tilt depth. Then the blessing and families, the
 * Muhurtham and reception cards with maps, a flip countdown with Add to Calendar and Share,
 * photos, gifts, a personal RSVP and a closing blessing.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';
import { fontStack, resolveTheme } from '../theme';
import type { RsvpInput, SitePayload } from '../types';
import { TmContext, buildData, greetingName } from './data';
import { Kolam, Lotus } from './art';
import { useHeight, useReveal } from './motion';
import { CountdownSection, EventsSection, FooterSection, GallerySection, GiftsSection, Hero, IntroSection, RsvpSection, type TmSectionProps } from './sections';
import './thirumanam.css';

interface Props {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

const SECTIONS: Record<string, ComponentType<TmSectionProps>> = {
  INTRO: IntroSection, EVENT_DETAILS: EventsSection, LOCATION: EventsSection, COUNTDOWN: CountdownSection,
  GALLERY: GallerySection, GIFTS: GiftsSection, FOOTER: FooterSection,
};

export function ThirumanamSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: Props) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const d = useMemo(() => buildData(payload), [payload]);
  const calm = !!useReducedMotion() || theme.animation === 'none';
  const scrollRef = useRef<HTMLDivElement>(null);
  const frameHeight = useHeight(scrollRef, embedded);
  const mainRef = useReveal<HTMLElement>([payload]);
  const [pastHero, setPastHero] = useState(false);

  const opening = payload.sections.find((s) => s.type === 'OPENING');
  const hasOpening = !!opening && theme.opening !== 'none';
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
    const onScroll = () => setPastHero((el ? el.scrollTop : scrollY) > (el ? el.clientHeight : innerHeight) * 0.9);
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, [embedded]);

  const seen = new Set<ComponentType<TmSectionProps>>();
  const rootStyle = {
    '--tm-kumkum': theme.primary,
    '--tm-gold': theme.accent,
    '--tm-ivory': theme.background,
    '--tm-surface': theme.surface,
    '--tm-ink': theme.text,
    '--tm-head': fontStack(theme.headingFont),
    '--tm-body': fontStack(theme.bodyFont),
    '--tm-vh': embedded ? `${frameHeight ?? 700}px` : '100svh',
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
    <TmContext.Provider value={{ d, payload, values: payload.values, calm, embedded, colors: { primary: theme.primary, accent: theme.accent } }}>
      <div className={`tm-root ${calm ? 'tm-calm' : ''}`} style={rootStyle} data-preset="thirumanam">
        {embedded ? <div ref={scrollRef} className="h-full overflow-x-hidden overflow-y-auto">{content}</div> : content}

        {payload.sections.some((s) => s.type === 'RSVP') && payload.rsvp.open && opened && pastHero && (
          <button
            type="button"
            onClick={() => mainRef.current?.querySelector('[data-tm="rsvp"]')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })}
            className={`tm-btn ${embedded ? 'absolute' : 'fixed'} right-4 bottom-4 z-40 shadow-lg`}
          >
            RSVP
          </button>
        )}

        {cover && (
          <Envelope
            embedded={embedded}
            calm={calm}
            guest={greetingName(payload)}
            lead={opening?.title || 'You are cordially invited to the wedding of'}
            names={d.pair}
            prompt={opening?.subtitle || 'Tap to open'}
            onOpen={() => { setOpened(true); if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1'); }}
            onGone={() => setCover(false)}
          />
        )}
      </div>
    </TmContext.Provider>
  );
}

/** Ivory envelope with gold borders and a kumkum-red "உ" seal; the flap opens and the card rises. */
function Envelope({ embedded, calm, guest, lead, names, prompt, onOpen, onGone }: {
  embedded: boolean; calm: boolean; guest: string; lead: string; names: string; prompt: string; onOpen: () => void; onGone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const start = () => {
    if (open) return;
    setOpen(true);
    onOpen();
    setTimeout(onGone, calm ? 50 : 2400);
  };
  return (
    <div className={`tm-env-screen ${open ? 'open' : ''} ${embedded ? 'absolute' : 'fixed'} inset-0 z-50`} role="dialog" aria-label="Invitation envelope">
      <div className="tm-hero-bg" aria-hidden="true" />
      <p className="tm-env-guest">{guest ? <>Dear <strong>{guest}</strong>,</> : 'Dear guest,'}</p>
      <button type="button" className="tm-envelope" onClick={start} aria-label="Open the invitation">
        <span className="tm-env-back" aria-hidden="true" />
        <span className="tm-env-card">
          <Lotus className="w-10" />
          <span className="tm-env-lead">{lead}</span>
          <span className="tm-env-names">{names}</span>
          <Kolam className="w-28" />
        </span>
        <span className="tm-env-front" aria-hidden="true" />
        <span className="tm-env-flap" aria-hidden="true" />
        <span className="tm-env-seal" aria-hidden="true">உ</span>
      </button>
      <p className="tm-env-prompt">{prompt}</p>
    </div>
  );
}
