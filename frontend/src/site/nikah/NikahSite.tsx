/**
 * The Nikah design: a complete invitation website (emerald & gold, 3D Walima-card hero with
 * foliage, peach roses, swinging lanterns and falling petals,
 * Quran verse, couple cards, multi-event cards, good-to-know, gallery, RSVP, FAQ, dua footer).
 * Ported from the standalone nikah-wedding site and driven by the same SitePayload as
 * every other template, so template previews, customer previews and the public link
 * all render it. Selected by SiteRenderer when the theme preset is 'nikah'.
 */
import { AddPhotoButton } from '../SiteEdit';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import type React from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { assetUrl } from '../../services/api/domain';
import { icsFor, interpolate, longDate, mapsSearchUrl, resolveTheme, str } from '../theme';
import type { ListItem, RsvpInput, SitePayload, SiteSection } from '../types';
import { googleCalendarUrl, parseWhen, splitDetails, splitVenue } from '../shared/eventText';
import { useRsvpForm, type RsvpChoice } from '../shared/useRsvpForm';
import { ArchOutline, CornerFoliage, CrescentStar, Divider, Foliage, Lantern, Petals, StarPattern } from './ornaments';
import { Celebrate, Countdown, NikahContext, Reveal, Sparkles, Tilt, useNikah } from './motion';
import './nikah.css';

interface NikahSiteProps {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

type Values = Record<string, unknown>;
interface SectionProps { section: SiteSection; values: Values; payload: SitePayload; onRsvp?: NikahSiteProps['onRsvp'] }

const list = (v: unknown): ListItem[] => (Array.isArray(v) ? v.filter((x): x is ListItem => !!x && typeof x === 'object') : []);
const images = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const sectionId = (s: SiteSection) => `s-${s.id}`;

const NAV: Record<string, string> = { STORY: 'Couple', SCHEDULE: 'Events', EVENT_DETAILS: 'Events', DRESS_CODE: 'Good to know', GALLERY: 'Gallery', RSVP: 'RSVP', FAQ: 'FAQ' };

function coupleNames(values: Values, heroTitle?: string | null) {
  let bride = str(values.brideName);
  let groom = str(values.groomName);
  if (!bride || !groom) {
    const parts = (interpolate(heroTitle, values) || str(values.hostNames)).split(/\s+&\s+/);
    bride ||= parts[0] ?? '';
    groom ||= parts[1] ?? '';
  }
  return { bride, groom };
}

// ====================================================================== root

export function NikahSite({ payload, embedded = false, onRsvp, openingStorageKey, showOpening = true }: NikahSiteProps) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const values = payload.values;
  const reduce = !!useReducedMotion();
  const calm = reduce || theme.animation === 'none';
  const scrollRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(0);
  const [menu, setMenu] = useState(false);

  const opening = payload.sections.find((s) => s.type === 'OPENING');
  const alreadyOpened = !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [stage, setStage] = useState<'closed' | 'opening' | 'gone'>(() =>
    !showOpening || !opening || theme.opening === 'none' || alreadyOpened || calm ? 'gone' : 'closed');

  // Doors open by themselves after a moment, or on tap.
  useEffect(() => {
    if (stage === 'closed') {
      const t = setTimeout(() => setStage('opening'), 1300);
      return () => clearTimeout(t);
    }
    if (stage === 'opening') {
      const t = setTimeout(() => {
        setStage('gone');
        if (openingStorageKey) sessionStorage.setItem(openingStorageKey, '1');
      }, 1700);
      return () => clearTimeout(t);
    }
  }, [stage, openingStorageKey]);

  // Lock page scroll while the full-page doors are shut.
  useEffect(() => {
    if (embedded || stage === 'gone') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embedded, stage]);

  useEffect(() => {
    const el = embedded ? scrollRef.current : null;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = el ? el.scrollTop : window.scrollY;
      const max = el ? el.scrollHeight - el.clientHeight : document.documentElement.scrollHeight - window.innerHeight;
      progressRef.current?.style.setProperty('transform', `scaleX(${max > 0 ? top / max : 0})`);
      setScrollY(top);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    const target: HTMLElement | Window = el ?? window;
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => { target.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, [embedded]);

  const scrollTo = (id: string) => {
    setMenu(false);
    (rootRef.current ?? document).querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  const toTop = () => (scrollRef.current ? scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' }) : window.scrollTo({ top: 0, behavior: 'smooth' }));

  const hero = payload.sections.find((s) => s.type === 'HERO');
  const { bride, groom } = coupleNames(values, hero?.title);
  const initials = bride && groom ? `${bride[0]} & ${groom[0]}` : (bride || groom || '♥').slice(0, 1);
  const seen = new Set<string>();
  const nav = payload.sections.filter((s) => NAV[s.type] && !seen.has(NAV[s.type]) && seen.add(NAV[s.type]));
  const solid = scrollY > 40 || menu;
  const viewportH = embedded ? (scrollRef.current?.clientHeight ?? 600) : (typeof window !== 'undefined' ? window.innerHeight : 800);

  const vars = {
    '--nk-jade': theme.primary,
    '--nk-gold': theme.accent,
    '--nk-ivory': theme.background,
    '--nk-ink': theme.text,
  } as CSSProperties;

  const content = (
    <>
      <header className={`sticky top-0 z-40 -mb-16 h-16 transition-colors ${solid ? 'bg-(--nk-deep)/95 shadow-lg backdrop-blur' : 'bg-transparent'}`}>
        <div ref={progressRef} className="nk-progress absolute inset-x-0 top-0" style={{ transform: 'scaleX(0)' }} aria-hidden="true" />
        <nav className="nk-container flex h-16 items-center justify-between px-5" aria-label="Invitation sections">
          <button type="button" onClick={toTop} className="nk-display text-2xl font-semibold text-(--nk-gold-light) transition-transform duration-300 hover:scale-110">{initials}</button>
          {nav.length > 1 && (
            <>
              <button type="button" className="flex h-11 w-11 items-center justify-center rounded-full text-(--nk-ivory) @3xl:hidden" aria-label="Toggle menu" aria-expanded={menu} onClick={() => setMenu((o) => !o)}>
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
                </svg>
              </button>
              <ul className={`${menu ? 'flex' : 'hidden'} absolute inset-x-0 top-16 flex-col gap-1 bg-(--nk-deep)/95 px-5 pb-5 @3xl:static @3xl:flex @3xl:flex-row @3xl:gap-6 @3xl:bg-transparent @3xl:p-0`}>
                {nav.map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => scrollTo(sectionId(s))}
                      className={`nk-nav-link block py-2 text-[15px] transition hover:text-(--nk-gold-light) ${s.type === 'RSVP' ? 'font-semibold text-(--nk-gold-light)' : 'text-(--nk-ivory)/85'}`}>
                      {NAV[s.type]}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>
      </header>
      <main>
        {payload.sections.map((s) => {
          const props: SectionProps = { section: s, values, payload, onRsvp };
          switch (s.type) {
            case 'HERO': return <Hero key={s.id} {...props} />;
            case 'INTRO': return <Verse key={s.id} {...props} />;
            case 'STORY': return <Couple key={s.id} {...props} />;
            case 'SCHEDULE':
            case 'EVENT_DETAILS': return <Events key={s.id} {...props} />;
            case 'DRESS_CODE': return <GoodToKnow key={s.id} {...props} />;
            case 'GALLERY': return <Gallery key={s.id} {...props} />;
            case 'RSVP': return <Rsvp key={s.id} {...props} />;
            case 'FAQ': return <Faq key={s.id} {...props} />;
            case 'FOOTER': return <Footer key={s.id} {...props} />;
            default: return null;
          }
        })}
      </main>
    </>
  );

  return (
    <NikahContext.Provider value={{ scrollRoot: embedded ? scrollRef : null, overlayRoot: rootRef, embedded, calm, tilt: theme.effects3d, scrollTo }}>
      <div ref={rootRef} className={`nk-root relative ${embedded ? 'h-full overflow-hidden' : 'min-h-dvh'} ${calm ? 'nk-calm' : ''} ${stage !== 'gone' ? 'nk-hold' : ''}`} style={vars} data-preset="nikah">
        {embedded ? <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden">{content}</div> : content}

        <button type="button" onClick={toTop} aria-label="Back to top" tabIndex={scrollY > viewportH ? 0 : -1}
          className={`nk-top ${embedded ? 'absolute' : 'fixed'} ${scrollY > viewportH ? 'is-shown' : ''}`}>
          <CrescentStar className="h-6 w-6" />
        </button>

        {stage !== 'gone' && (
          <div className={`nk-intro ${embedded ? 'absolute' : 'fixed'} ${stage === 'opening' ? 'is-opening' : ''}`} onClick={() => setStage('opening')} role="presentation">
            <div className="nk-intro-door nk-intro-door-left"><ArchOutline className="nk-intro-arch text-(--nk-gold)" /></div>
            <div className="nk-intro-door nk-intro-door-right"><ArchOutline className="nk-intro-arch text-(--nk-gold)" /></div>
            <div className="nk-intro-seal">
              <CrescentStar className="h-16 w-16 text-(--nk-gold)" />
              <p className="nk-display mt-3 text-xl tracking-[0.3em] text-(--nk-gold-light) uppercase">{interpolate(opening?.subtitle, values) || 'You are invited'}</p>
              {payload.guest?.name && <p className="mt-2 text-sm text-(--nk-ivory)/80">Dear {payload.guest.name}</p>}
            </div>
          </div>
        )}
      </div>
    </NikahContext.Provider>
  );
}

// ================================================================= shared parts

function SectionTitle({ arabic, title, sub, light = false }: { arabic?: string; title: string; sub?: string; light?: boolean }) {
  return (
    <Reveal className="mb-12 text-center">
      {arabic && <p lang="ar" dir="rtl" className={`nk-arabic text-2xl ${light ? 'text-(--nk-gold-light)' : 'text-(--nk-gold)'}`}>{arabic}</p>}
      <h2 className={`nk-heading mt-1 ${light ? 'text-(--nk-ivory)!' : ''}`}>{title}</h2>
      <Divider className={`mt-4 ${light ? 'text-(--nk-gold-light)' : 'text-(--nk-gold)'}`} />
      {sub && <p className={`mx-auto mt-4 max-w-2xl ${light ? 'text-(--nk-ivory)/80' : 'text-(--nk-ink)/70'}`}>{sub}</p>}
    </Reveal>
  );
}

function FlatLanterns() {
  return (
    <>
      <Lantern className="nk-float pointer-events-none absolute top-0 left-[4%] hidden h-56 w-16 @xl:block" chain={90} />
      <Lantern className="nk-float pointer-events-none absolute top-0 right-[4%] hidden h-64 w-16 [animation-delay:.8s] @xl:block" chain={110} />
      <Lantern className="nk-float pointer-events-none absolute top-0 left-[16%] hidden h-40 w-12 opacity-70 [animation-delay:.4s] @5xl:block" chain={40} />
      <Lantern className="nk-float pointer-events-none absolute top-0 right-[16%] hidden h-44 w-12 opacity-70 [animation-delay:1.2s] @5xl:block" chain={50} />
    </>
  );
}

// ======================================================================= HERO

const BISMILLAH = 'بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const DUA = 'بَارَكَ ٱللَّٰهُ لَكُمَا وَبَارَكَ عَلَيْكُمَا وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ';

function cardDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return {
    day: d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
}

/** The printed Walima card, in 3D: tilts to the pointer, layers float at different depths. */
function InvitationCard({ bride, groom, lead, invite, date, venue, city, deadline }: {
  bride: string; groom: string; lead: string; invite: string; date: { day: string; time: string } | null; venue: string; city?: string; deadline: string;
}) {
  const { tilt, calm } = useNikah();
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const can3d = tilt && !calm;

  const move = (e: React.PointerEvent) => {
    const el = innerRef.current;
    if (!can3d || e.pointerType !== 'mouse' || !el || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-y * 16).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * 20).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
    el.classList.add('is-tilting');
  };
  const leave = () => {
    const el = innerRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    el.classList.remove('is-tilting');
  };

  return (
    <div ref={stageRef} className="nk-stage mx-auto" onPointerMove={move} onPointerLeave={leave}>
      <div className="nk-card3d">
        <div className="nk-card3d-float">
          <div ref={innerRef} className="nk-card3d-inner">
            <div className="nk-card-face">
              <StarPattern className="text-(--nk-gold)" opacity={0.07} drift={false} />
              <span className="nk-card-frame" />
              <span className="nk-card-frame nk-card-frame-2" />
            </div>

            {/* foliage and roses in the corners, floating above the card */}
            {([['left-0 top-0', '', 'w-[46%]', 0.5], ['right-0 top-0', '-scale-x-100', 'w-[40%]', 0.7], ['left-0 bottom-0', '-scale-y-100', 'w-[34%]', 0.9], ['right-0 bottom-0', '-scale-100', 'w-[48%]', 1.1]] as const).map(([pos, flip, w, d]) => (
              <div key={pos} className={`nk-z2 pointer-events-none absolute ${pos} ${w}`}>
                <div className={flip}>
                  <div className="nk-grow" style={{ animationDelay: `${d + 0.6}s` }}><Foliage className="nk-sway block w-full" /></div>
                </div>
              </div>
            ))}

            {/* glowing lanterns */}
            <div className="nk-z3 pointer-events-none absolute right-[9%] top-0 h-[30%] w-[12%]"><Lantern className="nk-swing h-full w-full" chain={34} /></div>
            <div className="nk-z3 pointer-events-none absolute left-[4.5%] top-[47%] h-[19%] w-[8%]"><Lantern className="nk-swing h-full w-full [animation-delay:-2.5s]" chain={14} /></div>

            <div className="nk-z1 absolute inset-0 flex flex-col items-center justify-center px-[15%] text-center">
              <p lang="ar" dir="rtl" className="nk-arabic nk-gold-text text-[8.5cqw] leading-[1.3]">{BISMILLAH}</p>
              <p className="nk-display mt-[0.5cqw] text-[3.1cqw] text-(--nk-ivory)/80 italic">In the name of Allah, the Most Gracious, the Most Merciful</p>
              <p className="nk-display mt-[4cqw] text-[3.8cqw] text-(--nk-ivory)/90 italic">{lead}</p>
              <h1 className="nk-script mt-[1.5cqw] leading-[1.05]">
                <span className="nk-gold-text text-[12.5cqw]">{bride}</span>{' '}
                <span className="nk-gold-text mx-[1.5cqw] text-[9cqw]">&amp;</span>{' '}
                <span className="nk-gold-text text-[12.5cqw]">{groom}</span>
              </h1>
              <p className="nk-display mt-[2cqw] max-w-[60cqw] text-[3.8cqw] leading-snug text-(--nk-ivory)/90 italic">{invite}</p>
              <Divider className="!mt-[3cqw] !h-[4cqw] !w-[40cqw] text-(--nk-gold)" />
              {date && (
                <p className="nk-display mt-[2cqw] text-(--nk-gold-light)">
                  <span className="block text-[4.4cqw] font-semibold">{date.day}</span>
                  <span className="block text-[3.6cqw] tracking-[0.2em] uppercase">{date.time}</span>
                </p>
              )}
              {venue && <p className="nk-display mt-[1.5cqw] text-[4.2cqw] italic text-(--nk-ivory)">{venue}</p>}
              {city && <p className="text-[3.2cqw] text-(--nk-ivory)/75">{city}</p>}
              {deadline && <p className="nk-display mt-[2.5cqw] text-[3.3cqw] text-(--nk-gold-light)/90 italic">Please RSVP by {deadline}</p>}
              <p lang="ar" dir="rtl" className="nk-arabic nk-gold-text mt-[3cqw] text-[3.6cqw] leading-relaxed">{DUA}</p>
            </div>

            <span className="nk-card-glare" />
          </div>
        </div>
        <div className="nk-card-shadow" />
      </div>
    </div>
  );
}

function Hero({ section, values }: SectionProps) {
  const { scrollTo, overlayRoot } = useNikah();
  const { bride, groom } = coupleNames(values, section.title);
  const date = str(values.eventDate);
  const city = str(values.venueAddress).split(/[,\n]/).pop()?.trim();
  const message = str(values.message);
  const hashtag = str(values.hashtag);
  const deadline = str(values.rsvpDeadline);
  const lead = interpolate(section.subtitle, values) || 'Together with their families';
  const invite = interpolate(section.body, values) || 'cordially invite you to the joyous celebration of their marriage';
  const goType = (type: string) => {
    const el = (overlayRoot.current ?? document).querySelector(`[data-nk="${type}"]`);
    if (el?.id) scrollTo(el.id);
  };

  return (
    <section id={sectionId(section)} data-nk="HERO" className="relative isolate overflow-hidden px-4 pt-24 pb-16 text-(--nk-ivory)">
      <div className="nk-hero-bg" aria-hidden="true" />
      <StarPattern className="text-(--nk-gold)" opacity={0.1} />
      <Sparkles count={40} />
      <Petals count={18} />
      <FlatLanterns />
      <CornerFoliage corners={['bl', 'br']} size="w-28 @3xl:w-48 opacity-80" />

      <div className="nk-container relative flex flex-col items-center text-center">
        <InvitationCard bride={bride} groom={groom} lead={lead} invite={invite} date={date ? cardDate(date) : null}
          venue={str(values.venue)} city={city} deadline={deadline ? longDate(deadline) : ''} />

        {message && <p className="nk-rise-in mt-14 max-w-xl text-(--nk-ivory)/85 [animation-delay:1.4s]">{message}</p>}

        {date && (
          <div className={`nk-rise-in ${message ? 'mt-8' : 'mt-14'} w-full max-w-md [animation-delay:1.6s]`}>
            <Countdown date={date} />
          </div>
        )}

        <div className="nk-rise-in mt-8 flex flex-wrap justify-center gap-3 [animation-delay:1.8s]">
          <button type="button" onClick={() => goType('RSVP')} className="nk-btn nk-btn-gold nk-shine nk-pulse">RSVP now</button>
          <button type="button" onClick={() => goType('EVENTS')} className="nk-btn nk-btn-ghost nk-shine">View events</button>
        </div>
        {hashtag && <p className="mt-6 text-sm text-(--nk-gold-light)/80">{hashtag}</p>}

        <button type="button" onClick={() => goType('STORY')} aria-label="Scroll down" className="nk-cue mt-10 flex h-11 w-11 items-center justify-center rounded-full border border-(--nk-gold)/40 text-(--nk-gold-light)">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </div>
    </section>
  );
}

// ====================================================================== VERSE

function Verse({ section, values }: SectionProps) {
  const arabic = str(values.verseArabic);
  const text = str(values.verseText) || interpolate(section.body, values);
  const ref = str(values.verseRef);
  if (!arabic && !text) return null;
  return (
    <section id={sectionId(section)} data-nk="INTRO" className="nk-section nk-warm relative isolate overflow-hidden">
      <CornerFoliage size="w-24 @3xl:w-40 opacity-60" />
      <Reveal variant="zoom">
        <figure className="nk-container max-w-3xl text-center">
          {arabic && <p lang="ar" dir="rtl" className="nk-arabic text-3xl leading-[1.9] text-(--nk-jade) @3xl:text-4xl">{arabic}</p>}
          <Divider className="my-6 text-(--nk-gold)" />
          {text && <blockquote className="nk-display text-2xl leading-snug text-(--nk-ink)/85 italic @3xl:text-[28px]">{text}</blockquote>}
          {ref && <figcaption className="mt-4 text-sm font-medium text-(--nk-gold)">{ref} · meaning in English</figcaption>}
        </figure>
      </Reveal>
    </section>
  );
}

// ===================================================================== COUPLE

function Person({ name, fullName, relation, parents, about }: { name: string; fullName: string; relation: string; parents: string; about: string }) {
  return (
    <article className="nk-card flex h-full flex-col items-center p-8 text-center [transform-style:preserve-3d]">
      <div className="nk-depth-2 relative flex h-44 w-36 items-end justify-center">
        <ArchOutline className="absolute inset-0 h-full w-full text-(--nk-gold)" />
        <div className="absolute inset-[10px] top-[18px] rounded-t-full bg-linear-to-b from-(--nk-jade) to-(--nk-deep)" />
        <span className="nk-float nk-display relative mb-9 text-6xl font-semibold text-(--nk-gold-light)">{(name || fullName || '♥').charAt(0)}</span>
      </div>
      <h3 className="nk-depth-1 nk-display mt-6 text-3xl font-semibold text-(--nk-jade)">{fullName || name}</h3>
      {parents && <p className="mt-2 text-(--nk-ink)/70">{relation} of <span className="font-medium text-(--nk-ink)">{parents}</span></p>}
      {about && <p className="mt-4 max-w-sm text-(--nk-ink)/75">{about}</p>}
    </article>
  );
}

function Couple({ section, values }: SectionProps) {
  const { bride, groom } = coupleNames(values);
  const story = str(values.story);
  return (
    <section id={sectionId(section)} data-nk="STORY" className="nk-section nk-warm-2 relative isolate overflow-hidden">
      <div className="nk-container">
        <SectionTitle arabic="ٱلزَّوْجَان" title={interpolate(section.title, values) || 'The bride & groom'} sub={interpolate(section.subtitle, values) || undefined} />
        <div className="grid gap-6 @3xl:grid-cols-2">
          <Reveal variant="left"><Tilt className="rounded-2xl"><Person name={bride} fullName={str(values.brideFullName)} relation="Daughter" parents={str(values.brideParents)} about={str(values.brideAbout)} /></Tilt></Reveal>
          <Reveal variant="right" delay={150}><Tilt className="rounded-2xl"><Person name={groom} fullName={str(values.groomFullName)} relation="Son" parents={str(values.groomParents)} about={str(values.groomAbout)} /></Tilt></Reveal>
        </div>
        {story && (
          <Reveal variant="zoom" className="mx-auto mt-14 max-w-3xl text-center">
            <h3 className="nk-display text-3xl font-semibold text-(--nk-jade)">Our story</h3>
            <p className="mt-4 text-lg leading-relaxed text-(--nk-ink)/80">{story}</p>
          </Reveal>
        )}
      </div>
    </section>
  );
}

// ===================================================================== EVENTS

const KINDS = ['Mehndi', 'Haldi', 'Nikah', 'Walima', 'Reception', 'Engagement', 'Dinner'];

const ICONS = {
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  shirt: 'M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0z',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14c3.3 0 6 2.7 6 6',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  dot: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
};
const LINE_ICON: [RegExp, string][] = [[/^dress\s*:/i, ICONS.shirt], [/^seating\s*:/i, ICONS.people], [/^prayer\s*:/i, ICONS.moon]];

function Row({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 flex-none text-(--nk-gold)" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={icon} /></svg>
      <div className="text-(--nk-ivory)/85">{children}</div>
    </div>
  );
}

function Events({ section, values }: SectionProps) {
  const { bride, groom } = coupleNames(values);
  const couple = [bride, groom].filter(Boolean).join(' & ');
  let items = list(values.events ?? values.schedule);
  if (!items.length && (values.eventDate || values.venue)) {
    const d = str(values.eventDate);
    items = [{ title: interpolate(section.title, values) || 'Nikah Ceremony', time: d ? `${longDate(d)} · ${new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : '', subtitle: [str(values.venue), str(values.venueAddress)].filter(Boolean).join(' — ') }];
  }
  if (!items.length) return null;

  return (
    <section id={sectionId(section)} data-nk="EVENTS" className="nk-section relative isolate overflow-hidden bg-(--nk-jade) text-(--nk-ivory)">
      <div className="nk-hero-bg" aria-hidden="true" />
      <StarPattern className="text-(--nk-gold)" opacity={0.1} />
      <Sparkles count={20} />
      <CornerFoliage size="w-32 @3xl:w-52 opacity-70" />
      <div className="nk-container relative">
        <SectionTitle light arabic="ٱلْمُنَاسَبَات" title={interpolate(section.title, values) || 'Wedding events'} sub={interpolate(section.subtitle, values) || undefined} />
        <div className="grid gap-6 @3xl:grid-cols-2 @5xl:grid-cols-3">
          {items.map((e, i) => {
            const when = parseWhen(str(e.time));
            const { venue, address } = splitVenue(str(e.subtitle));
            const { lead, extra } = splitDetails(str(e.description));
            const kind = KINDS.find((k) => str(e.title).toLowerCase().includes(k.toLowerCase()));
            const location = [venue, address].filter(Boolean).join(', ');
            const calTitle = `${str(e.title)}${couple ? ` – ${couple}` : ''}`;
            return (
              <Reveal key={i} delay={i * 160} variant="flip">
                <Tilt className="rounded-2xl" max={8}>
                  <article className="flex h-full flex-col rounded-2xl border border-(--nk-gold)/30 bg-(--nk-deep)/60 p-6 shadow-2xl shadow-black/30 [transform-style:preserve-3d]">
                    <div className="nk-depth-1 flex items-start gap-4 [transform-style:preserve-3d]">
                      <div className="nk-depth-1 flex h-20 w-16 flex-none flex-col items-center justify-center rounded-t-full border border-(--nk-gold)/60 bg-(--nk-jade) pt-2">
                        {when.badge ? (
                          <>
                            <span className="nk-display text-3xl leading-none font-semibold text-(--nk-gold-light)">{when.badge.day}</span>
                            <span className="text-xs text-(--nk-ivory)/80">{when.badge.month}</span>
                          </>
                        ) : <CrescentStar className="h-7 w-7 text-(--nk-gold-light)" />}
                      </div>
                      <div>
                        {kind && <span className="text-sm font-medium text-(--nk-gold)">{kind}</span>}
                        <h3 className="nk-display text-3xl leading-tight font-semibold">{str(e.title)}</h3>
                        {when.badge && <p className="text-sm text-(--nk-ivory)/70">{when.badge.weekday}</p>}
                      </div>
                    </div>
                    {lead && <p className="mt-4 text-(--nk-ivory)/80">{lead}</p>}
                    <div className="mt-5 space-y-3 text-[15px]">
                      {when.timeLine && <Row icon={ICONS.clock}>{when.timeLine}</Row>}
                      {venue && (
                        <Row icon={ICONS.pin}>
                          <p className="font-medium text-(--nk-ivory)">{venue}</p>
                          {address && <p>{address}</p>}
                        </Row>
                      )}
                      {extra.map((line, n) => {
                        const icon = LINE_ICON.find(([re]) => re.test(line));
                        return <Row key={n} icon={icon?.[1] ?? ICONS.dot}>{icon ? line.replace(icon[0], '').trim() : line}</Row>;
                      })}
                    </div>
                    <div className="nk-depth-1 mt-auto flex flex-wrap gap-2 pt-6">
                      {location && <a href={mapsSearchUrl(location)} target="_blank" rel="noreferrer" className="nk-btn nk-btn-gold nk-shine px-4 text-sm">Get directions</a>}
                      {when.start && (
                        <>
                          <a href={googleCalendarUrl(calTitle, when.start, when.end, location, lead ?? '')} target="_blank" rel="noreferrer" className="nk-btn nk-btn-ghost px-4 text-sm">Google Calendar</a>
                          <a href={icsFor(calTitle, when.start.toISOString(), when.end?.toISOString(), location)} download={`${str(e.title).replace(/\s+/g, '-') || 'event'}.ics`} className="nk-btn nk-btn-ghost px-4 text-sm">.ics</a>
                        </>
                      )}
                    </div>
                  </article>
                </Tilt>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// =============================================================== GOOD TO KNOW

function GoodToKnow({ section, values }: SectionProps) {
  const deadline = str(values.rsvpDeadline);
  const items = [
    { title: 'Dress code', text: [str(values.dressCode), str(values.dressCodeNote)].filter(Boolean).join(' ') },
    { title: 'Etiquette', text: str(values.etiquette) || interpolate(section.body, values) },
    { title: 'Halal food', text: str(values.foodNote) },
    { title: 'RSVP by', text: deadline ? `Please reply by ${longDate(deadline)} so we can plan seating and food.` : '' },
  ].filter((i) => i.text);
  if (!items.length) return null;
  return (
    <section id={sectionId(section)} data-nk="DRESS_CODE" className="nk-section nk-warm">
      <div className="nk-container">
        <SectionTitle arabic="آدَاب" title={interpolate(section.title, values) || 'Good to know'} sub={interpolate(section.subtitle, values) || undefined} />
        <div className="grid gap-5 @xl:grid-cols-2">
          {items.map((i, n) => (
            <Reveal key={i.title} delay={n * 120} variant={n % 2 ? 'right' : 'left'}>
              <div className="nk-card nk-lift h-full p-6">
                <h3 className="nk-display text-2xl font-semibold text-(--nk-jade)">{i.title}</h3>
                <p className="mt-2 text-(--nk-ink)/75">{i.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================================================================== GALLERY

function Gallery({ section, values }: SectionProps) {
  const { overlayRoot, embedded } = useNikah();
  const pics = images(values.gallery).map((p) => assetUrl(p)!).filter(Boolean);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
      if (e.key === 'ArrowRight') setActive((i) => (i! + 1) % pics.length);
      if (e.key === 'ArrowLeft') setActive((i) => (i! - 1 + pics.length) % pics.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, pics.length]);

  const lightbox = active !== null && pics[active] && overlayRoot.current
    ? createPortal(
      <div role="dialog" aria-modal="true" aria-label="Photo" className={`nk-lightbox ${embedded ? 'absolute' : 'fixed'} inset-0 z-50 flex items-center justify-center bg-black/85 p-4`} onClick={() => setActive(null)}>
        <figure className="max-h-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
          <img key={active} src={pics[active]} alt="" className="nk-pop max-h-[70vh] rounded-lg" />
          <div className="mt-3 flex justify-center gap-3">
            <button type="button" className="nk-btn nk-btn-ghost" onClick={() => setActive((active - 1 + pics.length) % pics.length)}>Previous</button>
            <button type="button" className="nk-btn nk-btn-ghost" onClick={() => setActive(null)}>Close</button>
            <button type="button" className="nk-btn nk-btn-ghost" onClick={() => setActive((active + 1) % pics.length)}>Next</button>
          </div>
        </figure>
      </div>,
      overlayRoot.current)
    : null;

  return (
    <section id={sectionId(section)} data-nk="GALLERY" className="nk-section nk-warm-2">
      <div className="nk-container">
        <SectionTitle arabic="ذِكْرَيَات" title={interpolate(section.title, values) || 'Gallery'}
          sub={pics.length ? interpolate(section.subtitle, values) || undefined : 'Photos from the Nikah and Walima will be shared here, in shā’ Allāh.'} />
        {pics.length ? (
          <div className="columns-2 gap-4 @3xl:columns-3">
            {pics.map((src, i) => (
              <Reveal key={src + i} variant="zoom" delay={(i % 3) * 120} className="mb-4 break-inside-avoid">
                <button type="button" onClick={() => setActive(i)} className="group block w-full overflow-hidden rounded-xl" aria-label={`Open photo ${i + 1}`}>
                  <img src={src} alt="" loading="lazy" className="w-full transition duration-700 group-hover:scale-110 group-hover:rotate-1" />
                </button>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
            {['Mehndi', 'Nikah', 'Walima', 'Family'].map((t, n) => (
              <Reveal key={t} delay={n * 120} variant="flip">
                <Tilt className="rounded-t-full" max={14}>
                  <div className="nk-shimmer relative flex aspect-[3/4] flex-col items-center justify-center overflow-hidden rounded-t-full border border-(--nk-gold)/40 bg-linear-to-b from-(--nk-jade) to-(--nk-deep) text-(--nk-gold-light)">
                    <CrescentStar className="nk-float h-10 w-10 opacity-80" />
                    <span className="nk-display mt-3 text-2xl">{t}</span>
                    <span className="text-sm text-(--nk-ivory)/60">Coming soon</span>
                    <AddPhotoButton field="gallery" label="Add photos" className="mt-3 !px-3 !py-1.5 !text-xs" />
                  </div>
                </Tilt>
              </Reveal>
            ))}
          </div>
        )}
        {pics.length > 0 && <div className="mt-6 text-center"><AddPhotoButton field="gallery" label="Add more photos" /></div>}
      </div>
      {lightbox}
    </section>
  );
}

// ======================================================================= RSVP

const CHOICES: [RsvpChoice, string][] = [['ACCEPTED', 'Yes, in shā’ Allāh'], ['MAYBE', 'Not sure yet'], ['DECLINED', 'Sorry, I can’t']];

function Rsvp({ section, values, payload, onRsvp }: SectionProps) {
  const {
    rsvp, guest, isPreview, canAnswer, maxParty, editing, startEditing, status, setStatus,
    count, setCount, form, setField, errors, busy, done, celebrate, submit,
  } = useRsvpForm(payload, onRsvp);
  const deadline = rsvp.deadline ? longDate(rsvp.deadline) : null;
  const { bride, groom } = coupleNames(values);
  const onSubmit = (e: FormEvent) => submit(e, { declined: 'We will miss you, and we would be grateful for your duas.', saved: 'Your reply has been saved.' });

  const choice = (active: boolean) =>
    `flex min-h-11 cursor-pointer items-center justify-center rounded-xl border px-4 py-3 text-center transition ${active ? 'border-(--nk-gold) bg-(--nk-gold)/15 font-medium text-(--nk-jade)' : 'border-(--nk-jade)/20 hover:border-(--nk-gold)/60'}`;

  const sub = interpolate(section.subtitle, values) || (deadline && rsvp.open ? `Please reply by ${deadline}.${rsvp.allowUpdates ? ' Already replied? You can change your answer at any time.' : ''}` : undefined);

  return (
    <section id={sectionId(section)} data-nk="RSVP" className="nk-section relative isolate overflow-hidden bg-(--nk-deep)">
      <div className="nk-hero-bg" aria-hidden="true" />
      <StarPattern className="text-(--nk-gold)" opacity={0.12} />
      <Sparkles count={24} />
      <Petals count={10} />
      <FlatLanterns />
      <CornerFoliage four size="w-28 @3xl:w-44 opacity-75" />
      <div className="nk-container relative max-w-2xl">
        <SectionTitle light arabic="تَأْكِيدُ ٱلْحُضُور" title={interpolate(section.title, values) || 'Kindly RSVP'} sub={sub} />

        <Reveal variant="zoom">
          <div className="nk-card relative p-6 @xl:p-8">
            <Celebrate fire={celebrate} />
            {payload.guestLinkInvalid && (
              <p className="mb-5 rounded-lg bg-(--nk-gold)/15 p-3 text-sm text-(--nk-ink)">Your personal link is no longer valid. Please ask the family for a new one{rsvp.allowOpenRsvp ? ', or reply below' : ''}.</p>
            )}
            {guest && editing && <p className="nk-display mb-4 text-2xl font-semibold text-(--nk-jade)">Dear {guest.name},</p>}

            {!rsvp.open ? (
              <p className="text-center text-(--nk-ink)/80">{rsvp.reason}{str(values.contactName) && <> Please contact {str(values.contactName)}{str(values.contactPhone) && <> on <span className="whitespace-nowrap">{str(values.contactPhone)}</span></>}.</>}</p>
            ) : !canAnswer ? (
              <p className="text-center text-(--nk-ink)/80">Please reply using the personal invitation link the family sent you.</p>
            ) : !editing ? (
              <div className="nk-pop text-center" role="status">
                <p lang="ar" dir="rtl" className="nk-arabic text-3xl text-(--nk-gold)">جَزَاكُمُ ٱللَّٰهُ خَيْرًا</p>
                <h3 className="nk-display mt-2 text-3xl font-semibold text-(--nk-jade)">
                  {status === 'DECLINED' ? 'Thank you for letting us know' : status === 'MAYBE' ? 'Thank you, we hope you can make it' : 'Thank you for your RSVP'}
                </h3>
                {status === 'ACCEPTED' && rsvp.collectAttendingCount && <p className="mt-3 text-(--nk-ink)/75">We have reserved {count} seat{count === 1 ? '' : 's'} for you.</p>}
                {done && <p className="mt-3 text-(--nk-ink)/75">{done}</p>}
                {(rsvp.allowUpdates || isPreview) && <button type="button" className="nk-btn nk-btn-outline mt-6" onClick={startEditing}>Change my reply</button>}
              </div>
            ) : (
              <form onSubmit={onSubmit} noValidate className="space-y-5 text-left">
                {!guest && (
                  <div className="grid gap-5 @xl:grid-cols-2">
                    <div className="@xl:col-span-2">
                      <label htmlFor="nk-name" className="nk-label">Full name *</label>
                      <input id="nk-name" className="nk-input" value={form.name} onChange={(e) => setField('name', e.target.value)} autoComplete="name" />
                      {errors.name && <p className="nk-error">{errors.name}</p>}
                    </div>
                    <div>
                      <label htmlFor="nk-phone" className="nk-label">Phone (WhatsApp)</label>
                      <input id="nk-phone" className="nk-input" inputMode="tel" placeholder="+94 77 123 4567" value={form.phone} onChange={(e) => setField('phone', e.target.value)} autoComplete="tel" />
                      {errors.phone && <p className="nk-error">{errors.phone}</p>}
                    </div>
                    <div>
                      <label htmlFor="nk-email" className="nk-label">Email *</label>
                      <input id="nk-email" type="email" className="nk-input" value={form.email} onChange={(e) => setField('email', e.target.value)} autoComplete="email" />
                      {errors.email && <p className="nk-error">{errors.email}</p>}
                    </div>
                  </div>
                )}

                <fieldset>
                  <legend className="nk-label">Will you attend? *</legend>
                  <div className="grid gap-3 @xl:grid-cols-3">
                    {CHOICES.map(([v, t]) => (
                      <label key={v} className={choice(status === v)}>
                        <input type="radio" name="nk-status" className="sr-only" checked={status === v} onChange={() => setStatus(v)} />
                        {t}
                      </label>
                    ))}
                  </div>
                  {errors.status && <p className="nk-error">{errors.status}</p>}
                </fieldset>

                {status === 'ACCEPTED' && rsvp.collectAttendingCount && (
                  <div>
                    <span className="nk-label">Guests attending{maxParty > 1 ? ` (up to ${maxParty})` : ''}</span>
                    <div className="flex items-center gap-3">
                      <button type="button" aria-label="Fewer guests" className="h-11 w-11 rounded-full border border-(--nk-jade)/25 text-xl text-(--nk-jade) hover:bg-(--nk-jade)/5" onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
                      <span className="w-8 text-center text-xl font-medium tabular-nums" aria-live="polite">{count}</span>
                      <button type="button" aria-label="More guests" className="h-11 w-11 rounded-full border border-(--nk-jade)/25 text-xl text-(--nk-jade) hover:bg-(--nk-jade)/5" onClick={() => setCount((c) => Math.min(maxParty, c + 1))}>+</button>
                    </div>
                    {errors.attendingCount && <p className="nk-error">{errors.attendingCount}</p>}
                  </div>
                )}

                {status !== 'DECLINED' && rsvp.collectDietary && (
                  <div>
                    <label htmlFor="nk-diet" className="nk-label">Allergies or dietary needs</label>
                    <input id="nk-diet" className="nk-input" maxLength={300} value={form.dietary} onChange={(e) => setField('dietary', e.target.value)} placeholder="e.g. nut allergy, vegetarian" />
                  </div>
                )}
                {rsvp.collectMessage && (
                  <div>
                    <label htmlFor="nk-msg" className="nk-label">A note for {bride && groom ? `${bride} & ${groom}` : 'the couple'}</label>
                    <textarea id="nk-msg" rows={3} className="nk-input" maxLength={500} value={form.message} onChange={(e) => setField('message', e.target.value)} />
                  </div>
                )}

                {errors.form && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{errors.form}</p>}
                <button type="submit" disabled={busy} className="nk-btn nk-btn-jade nk-shine w-full">{busy ? 'Sending…' : 'Send RSVP'}</button>
                {isPreview && <p className="text-center text-xs text-(--nk-ink)/60">Preview — responses are not saved.</p>}
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ======================================================================== FAQ

function Faq({ section, values }: SectionProps) {
  const faqs = list(values.faqs);
  if (!faqs.length) return null;
  return (
    <section id={sectionId(section)} data-nk="FAQ" className="nk-section nk-warm-2">
      <div className="nk-container max-w-3xl">
        <SectionTitle title={interpolate(section.title, values) || 'Questions & answers'} sub={interpolate(section.subtitle, values) || undefined} />
        <Reveal>
          <div className="divide-y divide-(--nk-jade)/10 rounded-2xl border border-(--nk-jade)/10">
            {faqs.map((q, i) => (
              <details key={i} className="group px-5 py-4 transition-colors duration-300 open:bg-(--nk-ivory)/60 hover:bg-(--nk-ivory)/40">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-medium text-(--nk-jade)">
                  {str(q.title)}
                  <span className="text-2xl text-(--nk-gold) transition duration-300 group-open:rotate-[225deg]" aria-hidden="true">+</span>
                </summary>
                <p className="nk-faq-answer pt-2 pb-1 text-(--nk-ink)/75">{str(q.description)}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ===================================================================== FOOTER

function Footer({ section, values }: SectionProps) {
  const { bride, groom } = coupleNames(values);
  const name = str(values.contactName);
  const phone = str(values.contactPhone);
  const email = str(values.contactEmail);
  const note = interpolate(section.body, values);
  return (
    <footer id={sectionId(section)} data-nk="FOOTER" className="relative isolate overflow-hidden bg-(--nk-deep) px-5 py-16 text-center text-(--nk-ivory)">
      <div className="nk-hero-bg" aria-hidden="true" />
      <StarPattern className="text-(--nk-gold)" opacity={0.1} />
      <Sparkles count={18} />
      <CornerFoliage four size="w-24 @3xl:w-40 opacity-70" />
      <Reveal variant="zoom" className="nk-container relative">
        <CrescentStar className="nk-rock mx-auto h-10 w-10 text-(--nk-gold)" />
        <p lang="ar" dir="rtl" className="nk-arabic nk-gold-text mt-6 text-2xl leading-loose @3xl:text-3xl">
          بَارَكَ ٱللَّٰهُ لَكَ، وَبَارَكَ عَلَيْكَ، وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ
        </p>
        <p className="mx-auto mt-2 max-w-xl text-(--nk-ivory)/75">
          “May Allah bless you, shower His blessings upon you, and join you both in goodness.” — dua for the newlyweds (Abu Dawud, Tirmidhi)
        </p>

        {(name || phone || email) && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-(--nk-gold)/30 p-6">
            <h2 className="nk-display text-2xl font-semibold text-(--nk-gold-light)">{interpolate(section.title, values) || 'Questions? Contact the family'}</h2>
            {name && <p className="mt-2">{name}</p>}
            {phone && (
              <p className="mt-1">
                <a className="whitespace-nowrap underline decoration-(--nk-gold)/50 underline-offset-4" href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>
                {' · '}
                <a className="underline decoration-(--nk-gold)/50 underline-offset-4" href={`https://wa.me/${phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp</a>
              </p>
            )}
            {email && <p className="mt-1 break-all"><a className="underline decoration-(--nk-gold)/50 underline-offset-4" href={`mailto:${email}`}>{email}</a></p>}
          </div>
        )}

        {note && <p className="mx-auto mt-8 max-w-xl text-(--nk-ivory)/75">{note}</p>}
        {(bride || groom) && <p className="nk-gold-text nk-script mt-10 text-5xl">{[bride, groom].filter(Boolean).join(' & ')}</p>}
        {str(values.hashtag) && <p className="mt-1 text-(--nk-gold-light)">{str(values.hashtag)}</p>}
      </Reveal>
    </footer>
  );
}
