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
import { fontStack, resolveTheme, str } from '../theme';
import { WeddingMusicPlayer } from '../shared/WeddingMusicPlayer';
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
  // bumps when the guest opens the envelope, which (being a tap) lets the browser start audio
  const [musicSignal, setMusicSignal] = useState(0);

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
    <div className="tm-sheet">
    <OrnateFrame />
    <main ref={mainRef} className="tm-sheet-main">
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
    </div>
  );

  return (
    <TmContext.Provider value={{ d, payload, values: payload.values, calm, embedded, colors: { primary: theme.primary, accent: theme.accent } }}>
      <div className={`tm-root ${embedded ? '' : 'tm-root-page'} ${calm ? 'tm-calm' : ''}`} style={rootStyle} data-preset="thirumanam">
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

        {cover && (theme.opening === 'envelope' ? (
          <Envelope
            embedded={embedded}
            calm={calm}
            guest={greetingName(payload)}
            lead={opening?.title || 'Together with our families, we warmly welcome you'}
            names={d.pair}
            prompt={opening?.subtitle || 'Tap the seal to open'}
            onOpen={() => { setOpened(true); setMusicSignal((n) => n + 1); if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1'); }}
            onGone={() => setCover(false)}
          />
        ) : (
          <WelcomeOpening
            variant={theme.opening === 'curtain' || theme.opening === 'fade' ? theme.opening : 'gate'}
            embedded={embedded}
            calm={calm}
            guest={greetingName(payload)}
            lead={opening?.title || 'Together with our families, we warmly welcome you'}
            names={d.pair}
            date={d.start ? `${d.weekday}, ${d.dateLong}` : ''}
            prompt={opening?.subtitle || 'Tap to enter the celebration'}
            onOpen={() => { setOpened(true); setMusicSignal((n) => n + 1); if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1'); }}
            onGone={() => setCover(false)}
          />
        ))}

        <WeddingMusicPlayer
          musicUrl={str(payload.values.musicUrl)}
          style="mangala-isai"
          autoStartSignal={musicSignal}
          accentColor={theme.primary}
          placement="left"
          tone="light"
          contained={embedded}
        />
      </div>
    </TmContext.Provider>
  );
}

/**
 * The ornate Mughal-arch floral border wrapped around the whole page: the gold arch crowns the
 * hero, the gold rails run down both sides of every section and the floral bed closes the footer.
 * Slices (frame-*.webp) cut from the HD frame artwork, scaled proportionally (never stretched).
 */
function OrnateFrame() {
  return (
    <div className="tm-ornate" aria-hidden="true">
      <span className="tm-ornate-top" />
      <span className="tm-ornate-rail tm-ornate-rail-l" />
      <span className="tm-ornate-rail tm-ornate-rail-r" />
      <span className="tm-ornate-bottom" />
    </div>
  );
}

/** A welcome-card opener with selectable temple-gate, curtain or soft-fade motion. */
function WelcomeOpening({ variant, embedded, calm, guest, lead, names, date, prompt, onOpen, onGone }: {
  variant: 'gate' | 'curtain' | 'fade'; embedded: boolean; calm: boolean; guest: string; lead: string; names: string; date: string; prompt: string; onOpen: () => void; onGone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const start = () => {
    if (open) return;
    setOpen(true);
    onOpen();
    setTimeout(onGone, calm ? 50 : 1800);
  };
  return (
    <div className={`tm-welcome-screen tm-welcome-${variant} ${open ? 'opening' : ''} ${embedded ? 'absolute' : 'fixed'} inset-0 z-50`} role="dialog" aria-label="Wedding welcome">
      <div className="tm-hero-bg" aria-hidden="true" />
      <div className="tm-welcome-arch" aria-hidden="true" />
      <article className="tm-welcome-card">
        <div className="tm-welcome-card-frame">
          <Lotus className="tm-welcome-lotus" />
          <p className="tm-welcome-tamil" lang="ta">வணக்கம்</p>
          <p className="tm-welcome-guest">{guest ? <>Dear <strong>{guest}</strong>,</> : 'Dear family and friends,'}</p>
          <p className="tm-welcome-lead">{lead}</p>
          <h1 className="tm-welcome-names">{names}</h1>
          {date && <p className="tm-welcome-date">{date}</p>}
          <Kolam className="tm-welcome-kolam" />
          <button type="button" className="tm-welcome-button" onClick={start}>
            <span>Enter the invitation</span><span aria-hidden="true">→</span>
          </button>
          <p className="tm-welcome-prompt">{prompt}</p>
        </div>
      </article>
      <span className="tm-welcome-panel tm-welcome-panel-l" aria-hidden="true" />
      <span className="tm-welcome-panel tm-welcome-panel-r" aria-hidden="true" />
    </div>
  );
}

/**
 * A realistic paper envelope: textured ivory pocket with soft fold shadows, a kumkum & gold liner,
 * a 3D flap and a wax seal pressed with a gold "உ" (Pillaiyar Suzhi, the auspicious mark that opens
 * every Tamil wedding invitation). Tapping cracks the seal, lifts the flap and slides the card out.
 */
function Envelope({ embedded, calm, guest, lead, names, prompt, onOpen, onGone }: {
  embedded: boolean; calm: boolean; guest: string; lead: string; names: string; prompt: string; onOpen: () => void; onGone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const start = () => {
    if (open) return;
    setOpen(true);
    onOpen();
    setTimeout(onGone, calm ? 50 : 2950);
  };
  return (
    <div className={`tm-env-screen ${open ? 'open' : ''} ${embedded ? 'absolute' : 'fixed'} inset-0 z-50`} role="dialog" aria-label="Invitation envelope">
      <div className="tm-hero-bg" aria-hidden="true" />
      <p className="tm-env-guest">{guest ? <>Dear <strong>{guest}</strong>,</> : 'Dear guest,'}</p>
      <button type="button" className="tm-envelope" onClick={start} aria-label="Open the invitation">
        <span className="tm-env-shadow" aria-hidden="true" />
        <span className="tm-env-back" aria-hidden="true"><span className="tm-env-liner" /></span>
        <span className="tm-env-card">
          <Lotus className="w-10" />
          <span className="tm-env-lead">{lead}</span>
          <span className="tm-env-names">{names}</span>
          <Kolam className="w-28" />
        </span>
        <EnvelopePocket />
        <span className="tm-env-flap" aria-hidden="true">
          <span className="tm-env-flap-front"><EnvelopeFlap /></span>
          <span className="tm-env-flap-back" />
        </span>
        <span className="tm-env-seal" aria-hidden="true">
          <span className="tm-env-seal-half tm-env-seal-l"><WaxSeal /></span>
          <span className="tm-env-seal-half tm-env-seal-r"><WaxSeal /></span>
        </span>
      </button>
      <p className="tm-env-prompt">{prompt}</p>
    </div>
  );
}

/** Paper grain: fine brown noise clipped to whatever it is applied over. */
function PaperGrain({ id }: { id: string }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="3" seed="7" stitchTiles="stitch" />
      <feColorMatrix values="0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .14  0 0 0 .13 0" />
      <feComposite in2="SourceGraphic" operator="in" />
    </filter>
  );
}

/** Front pocket of the envelope: side flaps and a bottom flap, with fold creases and grain. */
function EnvelopePocket() {
  const left = 'M0 3 L141 113 Q147 118 141 123 L0 197 Z';
  const right = 'M300 3 L159 113 Q153 118 159 123 L300 197 Z';
  const bottom = 'M0 200 L136 104 Q150 95 164 104 L300 200 Z';
  return (
    <svg className="tm-env-pocket" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <PaperGrain id="tm-env-grain" />
        <linearGradient id="tm-env-side-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f3e7cb" /><stop offset="1" stopColor="#eadbb8" /></linearGradient>
        <linearGradient id="tm-env-side-r" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#efe2c3" /><stop offset="1" stopColor="#e5d4ae" /></linearGradient>
        <linearGradient id="tm-env-bottom" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#f7eed8" /><stop offset=".85" stopColor="#fbf4e4" /><stop offset="1" stopColor="#f2e6c8" /></linearGradient>
        <filter id="tm-env-lift" x="-5%" y="-20%" width="110%" height="140%"><feDropShadow dx="0" dy="-1.6" stdDeviation="1.8" floodColor="#5a3a12" floodOpacity=".22" /></filter>
      </defs>
      <path d={left} fill="url(#tm-env-side-l)" />
      <path d={right} fill="url(#tm-env-side-r)" />
      <g filter="url(#tm-env-lift)"><path d={bottom} fill="url(#tm-env-bottom)" /></g>
      <g filter="url(#tm-env-grain)"><path d={`${left}${right}${bottom}`} fill="#000" /></g>
      {/* creases: a dark fold line with a lit edge just beside it */}
      <path d="M0 200 L136 104 Q150 95 164 104 L300 200" fill="none" stroke="#b79a64" strokeOpacity=".45" strokeWidth=".9" />
      <path d="M2 198.5 L137 104.8 Q150 96.6 163 104.8 L298 198.5" fill="none" stroke="#fffaf0" strokeOpacity=".75" strokeWidth=".7" />
      <path d="M141 113 L0 3 M159 113 L300 3" stroke="#b79a64" strokeOpacity=".3" strokeWidth=".7" />
      <rect x=".5" y=".5" width="299" height="199" rx="5" fill="none" stroke="#c9ad74" strokeOpacity=".55" />
    </svg>
  );
}

/** Outside of the top flap: paper triangle with a rounded tip, a gold deckle line and grain. */
function EnvelopeFlap() {
  const d = 'M0 0 H300 L163 118 Q150 129 137 118 Z';
  return (
    <svg viewBox="0 0 300 128" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="tm-env-flap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fbf3e1" /><stop offset=".7" stopColor="#f5ead0" /><stop offset="1" stopColor="#ecdcb6" /></linearGradient>
      </defs>
      <path d={d} fill="url(#tm-env-flap)" />
      <g filter="url(#tm-env-grain)"><path d={d} fill="#000" /></g>
      <path d="M12 6 H288 L159 113 Q150 120 141 113 Z" fill="none" stroke="#c99a48" strokeOpacity=".55" strokeWidth=".8" strokeDasharray="0" />
      <path d="M0 .6 H300" stroke="#fffaf0" strokeWidth="1.2" />
    </svg>
  );
}

/** Kumkum-red wax seal with a pooled, irregular rim and a gold-pressed "உ". */
function WaxSeal() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="tm-wax" cx=".38" cy=".32" r=".75"><stop offset="0" stopColor="#c8473a" /><stop offset=".55" stopColor="#9c2419" /><stop offset="1" stopColor="#5e110b" /></radialGradient>
        <radialGradient id="tm-wax-well" cx=".6" cy=".65" r=".7"><stop offset="0" stopColor="#a52a1e" /><stop offset="1" stopColor="#7a1810" /></radialGradient>
        <linearGradient id="tm-wax-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0b8" /><stop offset=".45" stopColor="#e2b85c" /><stop offset="1" stopColor="#a87828" /></linearGradient>
      </defs>
      {/* poured-wax rim */}
      <path d="M50 3 C60 2 66 7 74 8 C84 10 87 18 92 26 C97 34 95 42 97 50 C99 60 94 66 92 74 C89 84 80 87 72 92 C64 97 57 95 49 97 C40 99 33 94 26 91 C16 87 12 79 8 71 C3 62 5 55 3 47 C2 37 7 31 11 23 C16 13 24 11 32 7 C38 4 44 4 50 3 Z" fill="url(#tm-wax)" />
      <path d="M50 3 C60 2 66 7 74 8 C84 10 87 18 92 26" fill="none" stroke="#e88b7c" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round" />
      {/* pressed well with a raised ring */}
      <circle cx="50" cy="50" r="33" fill="url(#tm-wax-well)" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#5a0f09" strokeOpacity=".55" strokeWidth="2" transform="translate(.8 1)" />
      <circle cx="50" cy="50" r="33" fill="none" stroke="#e7826f" strokeOpacity=".5" strokeWidth="1.2" transform="translate(-.6 -.8)" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="url(#tm-wax-gold)" strokeWidth=".9" strokeDasharray="1.2 2.4" />
      {/* embossed gold "உ" */}
      <text x="50" y="50" dy=".35em" textAnchor="middle" fontFamily="'Noto Serif Tamil', 'Nirmala UI', 'Latha', serif" fontWeight="700" fontSize="34" fill="#4a0c07" fillOpacity=".55" transform="translate(1 1.4)">உ</text>
      <text x="50" y="50" dy=".35em" textAnchor="middle" fontFamily="'Noto Serif Tamil', 'Nirmala UI', 'Latha', serif" fontWeight="700" fontSize="34" fill="url(#tm-wax-gold)">உ</text>
      <ellipse cx="36" cy="28" rx="10" ry="5" fill="#fff" fillOpacity=".16" transform="rotate(-30 36 28)" />
    </svg>
  );
}
