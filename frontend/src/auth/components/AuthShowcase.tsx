import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/* ------------------------------------------------------------------
   Image side of the auth pages: a slideshow of the invitation websites
   InviteAura builds for its five event types. Each slide shows a mock
   desktop site plus its mobile RSVP page, drawn in code (no image files).

   To use a real photo for a slide instead, put it in /public/auth/
   and set `image: '/auth/wedding.jpg'` on that slide.
   ------------------------------------------------------------------ */

type Ornament = 'floral' | 'balloons' | 'rings' | 'laurel' | 'starburst';

interface CardSpec {
  paper: string;
  ink: string;
  accent: string;
  soft: string;
  eyebrow: string;
  /** One line = a single big title; two lines = names joined by `joiner`. */
  names: [string] | [string, string];
  joiner?: string;
  detail: string;
  place: string;
  ornament: Ornament;
}

interface Slide {
  key: string;
  label: string;
  short: string;
  blurb: string;
  background: string;
  glow: string;
  image?: string;
  /** Address shown in the mock browser bar. */
  slug: string;
  /** Section links on the mock invitation website. */
  nav: [string, string, string, string];
  cta: string;
  card: CardSpec;
}

/** The site uses one colour: every slide sits on the same maroon backdrop. */
const MAROON_BG = 'linear-gradient(150deg, #3d0e17 0%, #5c1624 55%, #7a1f2e 100%)';
const MAROON_GLOW = '#c2566b';

export const SLIDES: Slide[] = [
  {
    key: 'wedding',
    label: 'Wedding Invitation Website',
    short: 'Wedding',
    blurb: 'A wedding invitation website with your story, ceremony schedule, venue map and online RSVPs.',
    slug: 'amara-and-nimal',
    nav: ['Our Story', 'Schedule', 'Venue', 'Gallery'],
    cta: 'RSVP Now',
    background: MAROON_BG,
    glow: MAROON_GLOW,
    card: {
      paper: '#F8F5F0',
      ink: '#4B382D',
      accent: '#B99A70',
      soft: '#C98D91',
      eyebrow: 'TOGETHER WITH THEIR FAMILIES',
      names: ['Amara', 'Nimal'],
      joiner: '&',
      detail: 'SATURDAY · 14 JUNE · 4 PM',
      place: 'KANDY, SRI LANKA',
      ornament: 'floral',
    },
  },
  {
    key: 'birthday',
    label: 'Birthday Invitation Website',
    short: 'Birthday',
    blurb: 'A birthday party website that collects RSVPs, dietary notes and birthday wishes from every guest.',
    slug: 'mayas-30th',
    nav: ['Party', 'Dress code', 'Venue', 'Wishes'],
    cta: 'I\'m coming!',
    background: MAROON_BG,
    glow: MAROON_GLOW,
    card: {
      paper: '#FFF8F1',
      ink: '#4A1D4F',
      accent: '#E2725B',
      soft: '#F2B84B',
      eyebrow: 'YOU ARE INVITED TO',
      names: ["Maya's 30th"],
      detail: 'FRIDAY · 8 AUGUST · 7 PM',
      place: 'THE ROOFTOP, COLOMBO',
      ornament: 'balloons',
    },
  },
  {
    key: 'engagement',
    label: 'Engagement Invitation Website',
    short: 'Engagement',
    blurb: 'An engagement website to share how it happened and invite loved ones to celebrate.',
    slug: 'ravi-and-dilini',
    nav: ['Our Story', 'Proposal', 'Venue', 'Gallery'],
    cta: 'RSVP Now',
    background: MAROON_BG,
    glow: MAROON_GLOW,
    card: {
      paper: '#FFF6F6',
      ink: '#5A2433',
      accent: '#C27C8E',
      soft: '#E8C7A0',
      eyebrow: 'ARE GETTING ENGAGED',
      names: ['Ravi', 'Dilini'],
      joiner: '&',
      detail: 'SUNDAY · 21 SEPTEMBER · 5 PM',
      place: 'GALLE FACE HOTEL',
      ornament: 'rings',
    },
  },
  {
    key: 'anniversary',
    label: 'Anniversary Invitation Website',
    short: 'Anniversary',
    blurb: 'An anniversary website with a love-story timeline, photo memories and heartfelt guest wishes.',
    slug: 'kamal-and-shanthi-25',
    nav: ['Timeline', 'Program', 'Venue', 'Memories'],
    cta: 'Join Us',
    background: MAROON_BG,
    glow: MAROON_GLOW,
    card: {
      paper: '#F7F8FA',
      ink: '#24324A',
      accent: '#8C9AB0',
      soft: '#C9A86A',
      eyebrow: 'CELEBRATING 25 YEARS OF',
      names: ['Kamal', 'Shanthi'],
      joiner: '&',
      detail: 'SATURDAY · 6 DECEMBER · 6 PM',
      place: 'CINNAMON GRAND',
      ornament: 'laurel',
    },
  },
  {
    key: 'corporate',
    label: 'Corporate Event Website',
    short: 'Corporate',
    blurb: 'A professional event website for galas, launches and conferences, with registration and guest tracking.',
    slug: 'nexora-annual-gala',
    nav: ['Agenda', 'Speakers', 'Venue', 'FAQ'],
    cta: 'Register',
    background: MAROON_BG,
    glow: MAROON_GLOW,
    card: {
      paper: '#F4F7F6',
      ink: '#12302E',
      accent: '#2E8A80',
      soft: '#C9A86A',
      eyebrow: 'NEXORA TECHNOLOGIES PRESENTS',
      names: ['Annual Gala'],
      detail: 'THURSDAY · 15 JANUARY · 7 PM',
      place: 'BMICH, COLOMBO',
      ornament: 'starburst',
    },
  },
];

const INTERVAL_MS = 5500;
const EASE = [0.22, 1, 0.36, 1] as const;

/* ----------------------------- ornaments ----------------------------- */

function OrnamentArt({ kind, accent, soft }: { kind: Ornament; accent: string; soft: string }) {
  switch (kind) {
    case 'floral':
      return (
        <g fill="none" stroke={accent} strokeWidth="0.9" strokeLinecap="round" transform="translate(-138 -93) scale(1)">
          <path d="M138 66c0 22-2 38-10 50" />
          <path d="M136 80c-9-4-16-2-20 4 8 3 15 2 20-4Z" />
          <path d="M134 94c9-5 17-3 21 3-9 3-16 2-21-3Z" />
          <path d="M131 106c-8-2-14 1-17 7 7 1 13-1 17-7Z" />
          <circle cx="138" cy="63" r="3.5" fill={soft} stroke="none" />
        </g>
      );
    case 'balloons':
      return (
        <g>
          <path d="M-18 4 C-14 16 -6 22 0 32 M0 -6 C2 10 -2 20 0 32 M18 6 C14 16 6 22 0 32" fill="none" stroke={accent} strokeWidth="0.7" />
          <ellipse cx="-18" cy="-10" rx="11" ry="14" fill={accent} opacity="0.85" />
          <ellipse cx="18" cy="-8" rx="10" ry="13" fill={soft} opacity="0.9" />
          <ellipse cx="0" cy="-21" rx="12" ry="15" fill={accent} opacity="0.55" />
          {[[-38, -20], [36, -26], [-32, 18], [34, 16], [-6, -44], [12, 26]].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="4" height="2" rx="0.5" fill={i % 2 ? soft : accent} transform={`rotate(${i * 37} ${x} ${y})`} />
          ))}
        </g>
      );
    case 'rings':
      return (
        <g fill="none" stroke={accent} strokeWidth="2">
          <circle cx="-9" cy="8" r="16" />
          <circle cx="9" cy="8" r="16" />
          <path d="M9 -8 L15 -15 L9 -23 L3 -15Z" fill={soft} strokeWidth="1" />
          <path d="M3 -15 H15" strokeWidth="0.7" />
        </g>
      );
    case 'laurel': {
      const leaves = [105, 130, 155, 180, 205, 230];
      return (
        <g>
          {[1, -1].map((side) =>
            leaves.map((deg, i) => {
              const rad = (deg * Math.PI) / 180;
              const x = 30 * Math.cos(rad) * side;
              const y = 30 * Math.sin(rad) * -1 + 4;
              const rot = side === 1 ? 180 - deg + 60 : deg - 180 - 60;
              return <ellipse key={`${side}-${i}`} cx={x} cy={y} rx="6.5" ry="2.6" fill={accent} opacity="0.8" transform={`rotate(${rot} ${x} ${y})`} />;
            }),
          )}
          <path d="M0 12 C-11 3 -7 -8 0 -2 C7 -8 11 3 0 12Z" fill={soft} />
        </g>
      );
    }
    case 'starburst':
      return (
        <g stroke={accent} strokeLinecap="round">
          <rect x="-22" y="-22" width="44" height="44" fill="none" stroke={soft} strokeWidth="0.8" transform="rotate(45)" />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i * Math.PI) / 8;
            const r2 = i % 2 ? 16 : 26;
            return <line key={i} x1={Math.cos(a) * 8} y1={Math.sin(a) * 8} x2={Math.cos(a) * r2} y2={Math.sin(a) * r2} strokeWidth="1" />;
          })}
          <circle r="4.5" fill={accent} stroke="none" />
        </g>
      );
  }
}

/* --------------------------- website mockups -------------------------- */

const SERIF = { fontFamily: 'Playfair Display, Georgia, serif' } as const;

function Ornament({ slide, className }: { slide: Slide; className: string }) {
  return (
    <svg viewBox="-50 -50 100 100" className={className} aria-hidden="true">
      <OrnamentArt kind={slide.card.ornament} accent={slide.card.accent} soft={slide.card.soft} />
    </svg>
  );
}

function Names({ card, size }: { card: CardSpec; size: string }) {
  return (
    <p className={`${size} italic leading-tight`} style={{ ...SERIF, color: card.ink }}>
      {card.names[0]}
      {card.names[1] && (
        <>
          {' '}
          <span className="not-italic" style={{ color: card.accent }}>{card.joiner}</span> {card.names[1]}
        </>
      )}
    </p>
  );
}

/** A desktop browser window showing the event's invitation website. */
export function BrowserMockup({ slide }: { slide: Slide }) {
  const { card } = slide;
  const tint = (alpha: string) => `${card.accent}${alpha}`;
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.6)] ring-1 ring-black/10">
      {/* browser chrome */}
      <div className="flex items-center gap-2 border-b border-black/5 bg-[#f3f1ef] px-3 py-2">
        <span className="h-2 w-2 rounded-full bg-[#ff5f57]" />
        <span className="h-2 w-2 rounded-full bg-[#febc2e]" />
        <span className="h-2 w-2 rounded-full bg-[#28c840]" />
        <span className="ml-2 flex-1 truncate rounded-md bg-white px-2 py-0.5 text-[9px] text-neutral-500">
          inviteaura.com/i/{slide.slug}
        </span>
      </div>

      <div style={{ background: card.paper, color: card.ink }}>
        {/* site nav */}
        <div className="flex items-center justify-between px-5 py-2.5 text-[8.5px] tracking-wide" style={{ borderBottom: `1px solid ${tint('33')}` }}>
          <span className="text-[11px] italic" style={{ ...SERIF, color: card.accent }}>
            {card.names.map((n) => n[0]).join(' & ')}
          </span>
          <span className="flex gap-3 opacity-70">
            {slide.nav.map((n) => <span key={n}>{n}</span>)}
          </span>
        </div>

        {/* hero */}
        <div className="relative flex flex-col items-center px-6 pb-5 pt-4 text-center">
          <Ornament slide={slide} className="h-12 w-12" />
          <p className="mt-1 text-[7.5px] tracking-[0.22em] opacity-70">{card.eyebrow}</p>
          <div className="mt-1.5"><Names card={card} size="text-[26px]" /></div>
          <div className="my-2.5 h-px w-14" style={{ background: card.soft }} />
          <p className="text-[8px] tracking-[0.16em] opacity-80">{card.detail}</p>
          <p className="mt-0.5 text-[8px] tracking-[0.2em] opacity-60">{card.place}</p>

          {/* countdown */}
          <div className="mt-3 flex gap-2">
            {[['42', 'Days'], ['08', 'Hours'], ['15', 'Mins']].map(([v, l]) => (
              <div key={l} className="w-11 rounded-md py-1" style={{ background: tint('1a') }}>
                <p className="text-[13px] leading-none" style={{ ...SERIF, color: card.ink }}>{v}</p>
                <p className="mt-0.5 text-[6.5px] uppercase tracking-wider opacity-60">{l}</p>
              </div>
            ))}
          </div>
          <span className="mt-3 rounded-full px-4 py-1.5 text-[8.5px] font-semibold tracking-wide text-white" style={{ background: card.accent }}>
            {slide.cta}
          </span>
        </div>

        {/* section cards */}
        <div className="grid grid-cols-3 gap-2 px-5 pb-4">
          {slide.nav.slice(0, 3).map((n) => (
            <div key={n} className="rounded-md p-2" style={{ background: tint('12'), border: `1px solid ${tint('26')}` }}>
              <p className="text-[8px] font-semibold" style={{ color: card.ink }}>{n}</p>
              <div className="mt-1 h-1 w-4/5 rounded-full" style={{ background: tint('40') }} />
              <div className="mt-1 h-1 w-3/5 rounded-full" style={{ background: tint('2a') }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** A phone showing the same website's RSVP form. */
export function PhoneMockup({ slide, className = '' }: { slide: Slide; className?: string }) {
  const { card } = slide;
  return (
    <div className={`rounded-[22px] bg-[#111] p-1.5 shadow-[0_24px_50px_-12px_rgba(0,0,0,0.7)] ${className}`}>
      <div className="relative flex h-full flex-col items-center overflow-hidden rounded-[17px] px-3 pb-3 pt-5 text-center" style={{ background: card.paper, color: card.ink }}>
        <span className="absolute left-1/2 top-1.5 h-1.5 w-10 -translate-x-1/2 rounded-full bg-[#111]" />
        <Ornament slide={slide} className="h-7 w-7 shrink-0" />
        <Names card={card} size="text-[13px]" />
        <p className="mt-1 text-[6px] tracking-[0.14em] opacity-70">{card.detail}</p>
        <div className="mt-auto w-full space-y-1.5 text-left">
          <p className="text-center text-[8px] font-semibold tracking-wide" style={{ color: card.accent }}>RSVP</p>
          <div className="rounded border px-1.5 py-1 text-[6.5px] opacity-60" style={{ borderColor: `${card.accent}55` }}>Your name</div>
          <div className="flex gap-1 text-[6.5px]">
            <span className="flex-1 rounded py-1 text-center text-white" style={{ background: card.accent }}>Attending</span>
            <span className="flex-1 rounded border py-1 text-center" style={{ borderColor: `${card.accent}55` }}>Can&rsquo;t go</span>
          </div>
          <div className="rounded py-1 text-center text-[7px] font-semibold text-white" style={{ background: card.ink }}>Send reply</div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ fit to box ----------------------------- */

/** Width the desktop mockup is designed at; it is scaled down to fit smaller spaces. */
const MOCKUP_WIDTH = 520;

/**
 * Scales its children down (never up) so they fit the space the parent gives,
 * keeping their proportions. Lets the mockup shrink on short or narrow screens
 * instead of pushing the caption and category buttons out of view.
 */
function FitToBox({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      if (!i.offsetWidth || !i.offsetHeight) return;
      const next = Math.min(1, o.clientWidth / i.offsetWidth, o.clientHeight / i.offsetHeight);
      setScale(next > 0 ? next : 1);
    };
    const ro = new ResizeObserver(update);
    ro.observe(o);
    ro.observe(i);
    update();
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={outer} className="relative h-full w-full">
      <div
        ref={inner}
        className="absolute left-1/2 top-1/2"
        style={{ width: MOCKUP_WIDTH, transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}

/* ------------------------------ showcase ------------------------------ */

function useSlideshow(count: number) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reduceMotion) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion, count]);

  return { index, setIndex, setPaused, autoplay: !paused && !reduceMotion };
}

function Backdrop({ slide }: { slide: Slide }) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={slide.key}
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.9, ease: 'easeInOut' }}
        style={{ background: slide.background }}
      >
        {slide.image && (
          <img
            src={slide.image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        )}
        <div
          className="absolute -right-24 -top-24 h-96 w-96 rounded-full opacity-30 blur-3xl motion-safe:animate-orb-drift"
          style={{ background: slide.glow }}
        />
        <div
          className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full opacity-20 blur-3xl motion-safe:animate-orb-drift-slow"
          style={{ background: slide.glow }}
        />
      </motion.div>
    </AnimatePresence>
  );
}

function SlideMockup({ slide, variant, className }: { slide: Slide; variant: 'desktop' | 'phone'; className: string }) {
  if (slide.image) return null;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={slide.key}
        className={className}
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -16, scale: 0.98 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        {variant === 'desktop' ? (
          <div className="relative pb-6 pr-10 motion-safe:animate-float">
            <BrowserMockup slide={slide} />
            <PhoneMockup slide={slide} className="absolute -bottom-2 right-0 h-[230px] w-[112px]" />
          </div>
        ) : (
          <PhoneMockup slide={slide} className="h-full w-full" />
        )}
      </motion.div>
    </AnimatePresence>
  );
}

/** Large image panel shown beside the form on desktop. */
export function AuthShowcase() {
  const { index, setIndex, setPaused, autoplay } = useSlideshow(SLIDES.length);
  const slide = SLIDES[index];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Invitation types"
      className="relative flex h-full w-full flex-col overflow-hidden rounded-[28px] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Backdrop slide={slide} />

      <div className="relative z-10 flex shrink-0 items-center justify-between px-6 pt-6 xl:px-8 xl:pt-8">
        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs tracking-wide backdrop-blur">
          Invitation websites · 5 event types
        </span>
        <span className="font-heading font-semibold text-sm tabular-nums text-white/70">
          {String(index + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
        </span>
      </div>

      <div className="relative z-10 min-h-0 flex-1 px-6 py-4 xl:px-8">
        <FitToBox>
          <SlideMockup slide={slide} variant="desktop" className="w-full" />
        </FitToBox>
      </div>

      <div className="relative z-10 shrink-0 px-6 pb-6 xl:px-8 xl:pb-8">
        <div className="rounded-2xl border border-white/15 bg-black/20 p-5 backdrop-blur-md xl:p-6 [@media(max-height:720px)]:p-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={slide.key}
              aria-live={autoplay ? 'off' : 'polite'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
            >
              <h2 className="font-heading font-semibold text-xl xl:text-2xl [@media(max-height:720px)]:text-xl">{slide.label}</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75 [@media(max-height:620px)]:hidden">{slide.blurb}</p>
            </motion.div>
          </AnimatePresence>

          <div className="mt-4 flex flex-wrap gap-2 [@media(max-height:720px)]:mt-3" role="tablist" aria-label="Choose an invitation type">
            {SLIDES.map((s, i) => {
              const active = i === index;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setIndex(i)}
                  className={`relative overflow-hidden rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active ? 'bg-white text-[#7a1f2e]' : 'bg-white/10 text-white/80 hover:bg-white/20'
                  }`}
                >
                  {s.short}
                  {active && autoplay && (
                    <motion.span
                      key={`bar-${index}`}
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-[#7a1f2e]"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: INTERVAL_MS / 1000, ease: 'linear' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Short image banner shown above the form on phones and tablets. */
export function AuthShowcaseBanner() {
  const { index, setIndex } = useSlideshow(SLIDES.length);
  const slide = SLIDES[index];

  return (
    <section aria-label="Invitation types" className="relative h-44 overflow-hidden rounded-2xl text-white sm:h-52">
      <Backdrop slide={slide} />
      <div className="relative z-10 flex h-full items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={slide.key}
              className="font-heading font-semibold text-xl leading-tight sm:text-2xl"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3 }}
            >
              {slide.label}
            </motion.p>
          </AnimatePresence>
          <div className="mt-3 flex gap-1.5">
            {SLIDES.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-label={`Show ${s.label}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/40'}`}
              />
            ))}
          </div>
        </div>
        <SlideMockup slide={slide} variant="phone" className="aspect-[9/17] h-[115%] shrink-0 translate-y-8" />
      </div>
    </section>
  );
}
