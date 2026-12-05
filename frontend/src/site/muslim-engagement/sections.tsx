/**
 * The page sections of the Muslim Engagement design, ported 1:1 from the original
 * preview and fed from the SitePayload (via useMe). Each maps to a template section type:
 *   HERO → Hero · INTRO → InviteCard · SCHEDULE/EVENT_DETAILS → Ceremonies · STORY → Couple
 *   GALLERY → Gallery · DRESS_CODE → BeforeYouArrive · RSVP → Rsvp · FOOTER → Finale
 */
import { AddPhotoButton } from '../SiteEdit';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { toApiError } from '../../services/api/errors';
import { googleCalendarUrl } from '../shared/eventText';
import { interpolate, str } from '../theme';
import type { RsvpInput, SiteSection } from '../types';
import { IMG, downloadIcs, useMe, type MeEvent } from './data';
import { LanternScene } from './LanternScene';
import { FlipNumber, Tilt, sprinkle, useCountdown, useParallax } from './motion';
import { ArchFrame, CountTile, Corner, Divider, Floater, Icon, Medallion } from './ornaments';

export interface MeSectionProps { section: SiteSection }

// ------------------------------------------------------------------ small pieces

const Kicker = ({ children }: { children: ReactNode }) => (
  <p className="font-display text-[11px] font-semibold tracking-[.3em] text-[#7a5a1e] uppercase">{children}</p>
);
const Title = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <h2 className={`foil font-serif text-[42px] font-semibold leading-tight ${className}`}>{children}</h2>
);
const Garland = ({ className = '' }: { className?: string }) => (
  <img src={IMG.garland} alt="" aria-hidden="true" className={`img-garland ${className}`} draggable={false} />
);
const HangingLanterns = ({ top = 0, size = 96 }: { top?: number; size?: number }) => (
  <div className="pointer-events-none absolute inset-x-0 z-[2] [perspective:600px]" style={{ top }} aria-hidden="true">
    <img src={IMG.lanternLeft} alt="" className="lantern-img left-1" style={{ width: size }} />
    <img src={IMG.lanternRight} alt="" className="lantern-img right-1" style={{ width: size, animationDelay: '-2.7s' }} />
  </div>
);
const Roses = ({ className = '' }: { className?: string }) => (
  <img src={IMG.roses} alt="" aria-hidden="true" className={`pointer-events-none mx-auto block select-none ${className}`} draggable={false} />
);

function Petals({ n = 10 }: { n?: number }) {
  const petals = useMemo(
    () => Array.from({ length: n }, (_, i) => ({
      left: (i * 37) % 100, dur: 11 + ((i * 7) % 8), delay: -((i * 13) % 14), dx: ((i % 5) - 2) * 30,
      size: 9 + (i % 4) * 3, leaf: i % 4 === 0, rx: 300 + (i % 3) * 200, ry: 200 + (i % 4) * 100,
    })),
    [n],
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden [perspective:700px]" aria-hidden="true">
      {petals.map((p, i) => (
        <span
          key={i}
          className="petal3d"
          style={{
            left: `${p.left}%`, width: p.size, height: p.size * 1.2, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`,
            '--dx': `${p.dx}px`, '--rx': `${p.rx}deg`, '--ry': `${p.ry}deg`,
            ...(p.leaf ? { background: 'radial-gradient(circle at 30% 30%,#a9c08c,#6f8a5a 60%,#4d6640)', borderRadius: '0 80% 0 80%' } : {}),
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

const text = (section: SiteSection, key: 'title' | 'subtitle' | 'body', fallback: string, values: Record<string, unknown>) =>
  interpolate(section[key], values) || fallback;

// ------------------------------------------------------------------ hero

const LANTERN_GLOWS = [
  { x: 19, y: 19.6, s: 1.15 }, { x: 9.4, y: 24.6, s: 0.9 }, { x: 16.4, y: 26.6, s: 1 },
  { x: 81, y: 19.8, s: 1.15 }, { x: 90.6, y: 24.6, s: 0.9 }, { x: 83.6, y: 26.8, s: 1 },
];
const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

function Letters3d({ text: word, start, className = '' }: { text: string; start: number; className?: string }) {
  return (
    <span className={className} aria-label={word} role="text">
      {[...word].map((ch, i) => (
        <span key={i} aria-hidden="true" className="l3d foil" style={{ animationDelay: `${start + i * 0.09}s` }}>{ch}</span>
      ))}
    </span>
  );
}

export function Hero({ opened, onScrollNext }: { opened: boolean; onScrollNext: () => void }) {
  const { d } = useMe();
  const ref = useParallax<HTMLElement>();
  const petals = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({
      left: (i * 41 + 7) % 100, dur: 11 + ((i * 7) % 9), delay: -((i * 17) % 18), dx: ((i % 5) - 2) * 45,
      size: 10 + (i % 4) * 4, z: [-60, 30, 120, 200][i % 4], rx: 360 + (i % 3) * 240, ry: 200 + (i % 4) * 120,
    })),
    [],
  );
  const sparkles = useMemo(
    () => Array.from({ length: 18 }, (_, i) => ({ x: 14 + ((i * 53) % 72), y: 10 + ((i * 37) % 62), dur: 2.4 + (i % 5) * 0.6, delay: -(i * 0.7) })),
    [],
  );
  const p = d.dateParts;
  return (
    <section ref={ref} className={`hero-stage relative h-[100svh] min-h-[680px] overflow-hidden bg-[#f4ecdd] ${opened ? 'go' : ''}`}>
      <div className="hero-scene">
        <div className="z-back absolute inset-0">
          <div className="absolute left-1/2 top-1/2 aspect-[939/1674] w-[max(100%,calc(max(100svh,680px)*0.561))] -translate-x-1/2 -translate-y-1/2">
            <div className="kenburns absolute inset-0">
              <img src={IMG.heroArch} alt="" className="h-full w-full select-none object-cover" draggable={false} />
              {LANTERN_GLOWS.map((g, i) => (
                <span key={i} className="lglow" style={{ left: `${g.x}%`, top: `${g.y}%`, width: `${15 * g.s}%`, animationDelay: `${-i * 0.45}s`, animationDuration: `${2.2 + (i % 3) * 0.5}s` }} />
              ))}
            </div>
          </div>
        </div>
        <div className="z-mid absolute inset-0">
          <div className="absolute left-1/2 top-1/2 aspect-[939/1674] w-[max(100%,calc(max(100svh,680px)*0.561))] -translate-x-1/2 -translate-y-1/2">
            <div className="absolute inset-x-[21%] top-[13.5%] flex flex-col items-center text-center" style={{ background: 'radial-gradient(ellipse 70% 60% at 50% 45%, rgba(251,246,236,.8), rgba(251,246,236,0) 75%)' }}>
              <p dir="rtl" lang="ar" className="h-in font-arabic text-[22px] font-bold leading-none text-[#8a6424] [text-shadow:0_1px_0_#fff]" style={delay(0.2)}>{d.bismillah}</p>
              <p className="h-in engrave mt-3 font-display text-[8.5px] font-semibold tracking-[.26em] uppercase" style={delay(0.5)}>{d.heroHosts}</p>
              <h1 className="font-script text-[58px] leading-[1.02] [perspective:600px]">
                <Letters3d text={d.bride.name} start={0.8} />
              </h1>
              <div className="flex w-full items-center justify-center gap-3">
                <span className="rule-grow h-px flex-1 origin-right bg-gradient-to-l from-[#b08a3a] to-transparent" style={delay(1.3)} />
                <span className="h-in font-serif text-[26px] italic leading-none text-[#9a7425]" style={delay(1.4)}>&amp;</span>
                <span className="rule-grow h-px flex-1 origin-left bg-gradient-to-r from-[#b08a3a] to-transparent" style={delay(1.3)} />
              </div>
              <h1 className="font-script text-[58px] leading-[1.02] [perspective:600px]">
                <Letters3d text={d.groom.name} start={1.5} />
              </h1>
              <p className="h-in engrave mt-1 font-serif text-[16px] font-semibold italic leading-snug" style={delay(2.2)}>{d.heroEvent}</p>
              {d.date && (
                <>
                  <div className="h-in mt-2.5 flex items-center gap-3 text-[#5c4422]" style={delay(2.5)}>
                    <span className="w-[72px] border-y border-[#b08a3a]/70 py-1 font-display text-[10px] font-semibold tracking-[.22em] uppercase">{p.weekday}</span>
                    <span className="foil font-display text-[36px] font-semibold leading-none">{p.day}</span>
                    <span className="w-[72px] border-y border-[#b08a3a]/70 py-1 font-display text-[10px] font-semibold tracking-[.22em] uppercase">{p.month}</span>
                  </div>
                  <p className="h-in engrave mt-1 font-display text-[10.5px] font-semibold tracking-[.28em]" style={delay(2.7)}>{p.year} · {p.time}</p>
                </>
              )}
              <span className="rule-grow mt-2 h-px w-24 bg-gradient-to-r from-transparent via-[#b08a3a] to-transparent" style={delay(3)} />
              <p className="h-in mt-1.5 font-serif text-[17px] font-bold leading-tight text-[#4a3518] [text-shadow:0_1px_0_#fff]" style={delay(3.1)}>{d.venueShort}</p>
              <p className="h-in engrave font-display text-[9.5px] font-semibold tracking-[.34em] uppercase" style={delay(3.2)}>{d.location}</p>
            </div>
          </div>
        </div>
        <div className="z-front pointer-events-none absolute inset-0" style={{ transformStyle: 'preserve-3d' }} aria-hidden="true">
          {sparkles.map((s, i) => (
            <span key={i} className="sparkle" style={{ left: `${s.x}%`, top: `${s.y}%`, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s` }} />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0" style={{ transformStyle: 'preserve-3d' }} aria-hidden="true">
          {petals.map((pt, i) => (
            <span
              key={i}
              className="petal3d"
              style={{
                left: `${pt.left}%`, width: pt.size, height: pt.size * 1.15, animationDuration: `${pt.dur}s`, animationDelay: `${pt.delay}s`,
                '--dx': `${pt.dx}px`, '--rx': `${pt.rx}deg`, '--ry': `${pt.ry}deg`, translate: `0 0 ${pt.z}px`,
              } as CSSProperties}
            />
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={onScrollNext}
        className="absolute bottom-[3.5%] left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 rounded-full bg-[#fbf6ec]/85 px-4 py-1.5 shadow-md ring-1 ring-[#c9a24a]/70 backdrop-blur-sm"
      >
        <span className="font-display text-[9.5px] font-semibold tracking-[.32em] text-[#5c4422]">SCROLL</span>
        <svg viewBox="0 0 20 20" className="nudge -mt-1 h-4 w-4 text-[#9a7425]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 7l6 6 6-6" />
        </svg>
      </button>
    </section>
  );
}

// ------------------------------------------------------------------ invitation card

const ScrollRod = () => (
  <div className="relative mx-auto h-4 w-[92%] rounded-full" style={{ background: 'linear-gradient(180deg,#f3d98a,#a17b2e 70%,#7a5a1e)', boxShadow: '0 4px 10px rgba(90,60,10,.3)', transform: 'translateZ(30px)' }}>
    <span className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%,#fff2bf,#c9a24a 55%,#7a5a1a)' }} />
    <span className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%,#fff2bf,#c9a24a 55%,#7a5a1a)' }} />
  </div>
);

export function InviteCard() {
  const { d } = useMe();
  return (
    <section id="invite" className="silk lace-sides relative overflow-hidden pb-14">
      <Garland />
      <HangingLanterns top={62} size={66} />
      <Petals n={8} />
      <Tilt max={12} className="roll-host relative z-[3] mx-auto mt-3 max-w-[310px] px-2">
        <ScrollRod />
        <div className="unroll mx-auto w-[88%]">
          <div className="paper relative overflow-hidden px-6 py-9 text-center shadow-[0_18px_40px_rgba(90,60,10,.22)] ring-1 ring-[#b8913f]/50">
            <span className="tilt-glare" aria-hidden="true" />
            <span className="pointer-events-none absolute inset-2 ring-1 ring-[#b8913f]/40" />
            <Corner className="absolute left-3 top-3 w-7" />
            <Corner className="absolute right-3 top-3 w-7 -scale-x-100" />
            <Corner className="absolute bottom-3 left-3 w-7 -scale-y-100" />
            <Corner className="absolute bottom-3 right-3 w-7 scale-[-1]" />
            <p dir="rtl" lang="ar" className="font-arabic text-[26px] font-bold leading-tight text-accent">{d.bismillah}</p>
            <p className="mt-2 font-display text-[9.5px] font-semibold tracking-[.2em] text-[#7a5a1e] uppercase">{d.blessing}</p>
            <p className="mt-5 font-serif text-[17px] italic text-ink">
              {d.greeting},<br />
              <span className="mark not-italic font-bold">{d.guestName}</span>
            </p>
            <p className="mt-2 font-serif text-[17px] font-semibold leading-snug text-ink">{d.inviteLine}</p>
            <Divider className="mx-auto my-4 w-40" />
            <p className="foil font-script text-[54px] leading-[1.1]">{d.bride.name}</p>
            {d.bride.nameAr && <p lang="ar" className="mt-1 font-arabic text-xl font-bold text-accent">{d.bride.nameAr}</p>}
            {d.bride.parents && <p className="mt-1 font-serif text-[15px] font-semibold text-ink-soft">{d.bride.relation} {d.bride.parents}</p>}
            <p className="my-2 font-serif text-3xl font-semibold italic text-[#9a7425]">&amp;</p>
            <p className="foil font-script text-[54px] leading-[1.1]">{d.groom.name}</p>
            {d.groom.nameAr && <p lang="ar" className="mt-1 font-arabic text-xl font-bold text-accent">{d.groom.nameAr}</p>}
            {d.groom.parents && <p className="mt-1 font-serif text-[15px] font-semibold text-ink-soft">{d.groom.relation} {d.groom.parents}</p>}
            {(d.verseAr || d.verseEn) && (
              <>
                <Divider className="mx-auto my-4 w-40" />
                {d.verseAr && <p dir="rtl" lang="ar" className="font-arabic text-2xl font-bold text-[#4d6640]">{d.verseAr}</p>}
                {d.verseEn && <p className="mt-1 font-serif text-[16px] font-semibold italic text-ink">“{d.verseEn}”</p>}
                {d.verseRef && <p className="font-display text-[9px] font-semibold tracking-[.2em] text-[#7a5a1e] uppercase">{d.verseRef}</p>}
              </>
            )}
            <p lang="ar" className="mt-3 font-arabic text-2xl font-bold text-accent">{d.titleAr}</p>
            {d.dateLong && <p className="chip mt-2 font-display text-[11px] tracking-[.15em]">{d.dateLong.toUpperCase()}</p>}
          </div>
        </div>
        <ScrollRod />
      </Tilt>
      <Roses className="relative z-[3] -mt-6 w-[78%]" />
    </section>
  );
}

// ------------------------------------------------------------------ ceremonies

function CeremonyCard({ ev, i }: { ev: MeEvent; i: number }) {
  const [flipped, setFlipped] = useState(false);
  const fromLeft = i % 2 === 0;
  return (
    <div className="roll-host">
      <div className="roll" style={{ '--from': fromLeft ? '-115%' : '115%', '--tip': fromLeft ? '-3deg' : '3deg' } as CSSProperties}>
        <Tilt max={12} tap={false}>
          <ArchFrame>
            <div className="flip">
              <div className={`flip-inner ${flipped ? 'flipped' : ''}`}>
                <div className="flip-face">
                  <Icon name={ev.icon} className="pop mx-auto h-14 w-14 text-gold drop-shadow-md" />
                  <h3 className="emboss mt-1 font-serif text-[27px] font-semibold italic leading-tight">{ev.title}</h3>
                  {ev.titleAr && <p lang="ar" className="font-arabic text-xl font-bold text-accent">{ev.titleAr}</p>}
                  {ev.when && <p className="chip mt-2 font-display text-[10px] tracking-[.14em]">{ev.when.toUpperCase()}</p>}
                  {ev.venue && (
                    <p className="mt-2 flex items-center justify-center gap-1 font-serif text-[16px] font-bold italic text-ink">
                      <Icon name="pin" className="h-4 w-4" /> {ev.venue}
                    </p>
                  )}
                  {ev.text && <p className="mx-auto mt-2 max-w-[225px] font-serif text-[15.5px] font-medium leading-snug text-ink-soft">{ev.text}</p>}
                  <button type="button" onClick={() => setFlipped(true)} className="press sage-btn mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-display text-[10px] font-semibold tracking-[.18em]">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M4 10a6 6 0 0 1 10.5-4M16 10a6 6 0 0 1-10.5 4M14 2v4h-4M6 18v-4h4" />
                    </svg>
                    SEE THE PROGRAMME
                  </button>
                </div>
                <div className="flip-face flip-back flex flex-col items-center justify-center">
                  {ev.titleAr && <p lang="ar" className="font-arabic text-2xl font-bold text-accent">{ev.titleAr}</p>}
                  <h3 className="emboss font-serif text-[26px] font-semibold italic">What happens</h3>
                  <Divider className="my-2 w-32" />
                  {ev.details.length > 0 && (
                    <ol className="space-y-2 text-left">
                      {ev.details.map((item, n) => (
                        <li key={`${n}-${item}`} className="flex items-center gap-2 font-serif text-[16px] font-semibold text-ink">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full gold-btn font-display text-[10px]">{n + 1}</span>
                          {item}
                        </li>
                      ))}
                    </ol>
                  )}
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <a href={ev.mapUrl} target="_blank" rel="noreferrer" className="press chip font-display text-[10px] tracking-[.12em]">MAPS</a>
                    {ev.calendarUrl && <a href={ev.calendarUrl} target="_blank" rel="noreferrer" className="press chip font-display text-[10px] tracking-[.12em]">ADD TO CALENDAR</a>}
                  </div>
                  <button type="button" onClick={() => setFlipped(false)} className="press mt-3 font-serif text-[15px] font-bold italic text-[#4d6640] underline decoration-gold underline-offset-4">
                    ← Flip back
                  </button>
                </div>
              </div>
            </div>
          </ArchFrame>
        </Tilt>
        <Roses className="-mt-10 w-[86%]" />
      </div>
    </div>
  );
}

export function Ceremonies({ section }: MeSectionProps) {
  const { d, payload } = useMe();
  if (!d.events.length) return null;
  return (
    <section className="lace-sides relative overflow-hidden px-4 pb-10 pt-12 text-center" style={{ background: 'linear-gradient(180deg,var(--base),var(--sandal) 50%,var(--base))' }}>
      <Floater kind="crescent" className="absolute left-9 top-8 w-9 opacity-80" />
      <Floater kind="star" className="absolute right-10 top-12 w-6" style={{ animationDelay: '-2s' }} />
      <Floater kind="bud" className="absolute left-8 top-[40%] w-7" style={{ animationDelay: '-3s' }} />
      <Floater kind="star" className="absolute right-9 top-[66%] w-6" style={{ '--r': '18deg' } as CSSProperties} />
      <div className="reveal relative z-[3] mx-auto max-w-[290px]">
        <Kicker>{text(section, 'subtitle', d.tagline, payload.values)}</Kicker>
        <Title className="mt-3">{text(section, 'title', 'The Ceremonies', payload.values)}</Title>
        <Divider className="mx-auto mt-1 w-44" />
        <p className="engrave mt-2 font-serif text-[15px] font-semibold italic">{text(section, 'body', 'Tap a card to see the programme ✦', payload.values)}</p>
      </div>
      <div className="relative z-[3] mt-10 space-y-6">
        {d.events.map((ev, i) => <CeremonyCard key={`${i}-${ev.title}`} ev={ev} i={i} />)}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ couple

export function Couple({ section }: MeSectionProps) {
  const { d, payload } = useMe();
  return (
    <section className="silk lace-sides relative overflow-hidden pb-14 text-center">
      <Garland />
      <HangingLanterns top={60} size={80} />
      <Tilt max={13} className="reveal relative z-[3] mx-auto -mt-6 w-[300px]" glare={false}>
        <div className="rounded-t-[150px] rounded-b-[26px] p-[8px] shadow-[0_22px_50px_rgba(90,60,10,.25)]" style={{ background: 'conic-gradient(from 0deg,#9a7425,#f3d98a,#b8902f,#fff0c0,#9a7425,#f3d98a,#9a7425)' }}>
          <div className="relative overflow-hidden rounded-t-[142px] rounded-b-[19px]" style={{ background: 'radial-gradient(ellipse at 50% 20%,#fffdf8 0%,var(--base) 70%)' }}>
            <span
              className="tilt-glare z-10"
              style={{ mixBlendMode: 'normal', background: 'radial-gradient(circle at var(--gx,30%) var(--gy,20%), rgba(255,255,255,.75), transparent 45%)', opacity: 'calc(var(--go,0) * .6)' }}
              aria-hidden="true"
            />
            <div className="pop-sm relative px-7 pt-16">
              <p className="font-display text-[11px] font-semibold tracking-[.3em] text-[#7a5a1e] uppercase">{text(section, 'subtitle', 'MEET', payload.values)}</p>
              <h2 className="foil font-script text-[50px] leading-none">{text(section, 'title', 'the Couple', payload.values)}</h2>
              <Divider className="mx-auto my-3 w-32" />
              {d.story && <p className="font-serif text-[16px] font-semibold leading-snug text-ink">{d.story}</p>}
              {d.hashtag && <p className="chip mt-4 font-serif text-[15px] italic">{d.hashtag}</p>}
            </div>
            <img src={d.coupleImage} alt={`${d.bride.name} and ${d.groom.name}`} className="relative -mt-2 block w-full select-none" draggable={false} />
            {!str(payload.values.coupleImage) && (
              <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center"><AddPhotoButton field="coupleImage" label="Add couple photo" /></div>
            )}
          </div>
        </div>
      </Tilt>
      <Roses className="relative z-[3] -mt-12 w-[80%]" />
    </section>
  );
}

// ------------------------------------------------------------------ gallery

const PLACEHOLDER_CROPS = [
  { size: '230%', pos: '50% 82%' },
  { size: '330%', pos: '12% 21%' },
  { size: '200%', pos: '50% 2%' },
  { size: '210%', pos: '50% 100%' },
];

function PhotoPlaceholder({ i, caption }: { i: number; caption: string }) {
  const crop = PLACEHOLDER_CROPS[i % PLACEHOLDER_CROPS.length];
  return (
    <div className="relative flex h-full w-full items-end justify-center overflow-hidden bg-[#f4ecdd]">
      <div className="absolute inset-0" style={{ backgroundImage: `url(${IMG.heroArch})`, backgroundSize: crop.size, backgroundPosition: crop.pos, backgroundRepeat: 'no-repeat' }} />
      {caption && (
        <span className="relative mb-5 rounded-full bg-[#fbf6ec]/90 px-3 py-1 font-serif text-[15px] font-bold italic text-ink shadow ring-1 ring-[#b8913f]/60">{caption}</span>
      )}
    </div>
  );
}

export function Gallery({ section }: MeSectionProps) {
  const { d, payload } = useMe();
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const touchX = useRef(0);
  const count = d.gallery.length;
  const go = (step: number) => {
    setTouched(true);
    setActive((a) => (a + step + count) % count);
  };
  useAutoAdvance(!touched && count > 1, () => setActive((a) => (a + 1) % count));
  if (!count) return null;
  return (
    <section className="lace-sides relative overflow-hidden px-6 pb-16 pt-12 text-center" style={{ background: 'linear-gradient(180deg,var(--base),var(--sandal))' }}>
      <div className="reveal relative z-[3]">
        <Kicker>{text(section, 'subtitle', 'Moments we treasure', payload.values)}</Kicker>
        <Title className="mt-1">{text(section, 'title', 'Gallery', payload.values)}</Title>
        <Divider className="mx-auto mt-1 w-40" />
        <p className="engrave mt-1 font-serif text-[15px] font-semibold italic">{text(section, 'body', 'Swipe or tap the side photos', payload.values)}</p>
      </div>
      <div
        className="coverflow relative z-[3] mx-auto mt-6 h-[350px] w-[230px]"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        {d.gallery.map((photo, n) => {
          let off = n - active;
          if (off > count / 2) off -= count;
          if (off < -count / 2) off += count;
          const dist = Math.abs(off);
          return (
            <button
              key={n}
              type="button"
              onClick={() => off !== 0 && go(off)}
              aria-label={photo.caption || `Photo ${n + 1}`}
              className="cf-item"
              style={{
                transform: `translateX(${off * 62}%) translateZ(${-dist * 150}px) rotateY(${-off * 42}deg)`,
                zIndex: 10 - dist,
                opacity: dist > 1.5 ? 0 : 1,
                filter: `brightness(${1 - dist * 0.12}) saturate(${1 - dist * 0.2})`,
              }}
            >
              <Tilt max={off === 0 ? 14 : 0} idle={false} tap={false} glare={off === 0} className="h-full">
                <div className="h-full rounded-t-[115px] rounded-b-lg p-2 shadow-[0_18px_34px_rgba(90,60,10,.3)]" style={{ background: 'linear-gradient(180deg,#f3d98a,#9a7425)' }}>
                  <div className="h-full overflow-hidden rounded-t-[107px] rounded-b-md">
                    {photo.src ? <img src={photo.src} alt={photo.caption} className="h-full w-full object-cover" /> : (
                      <div className="relative h-full">
                        <PhotoPlaceholder i={n} caption={photo.caption} />
                        {off === 0 && <div className="absolute inset-x-0 bottom-[18%] flex justify-center"><AddPhotoButton field="moments" label="Add photo" /></div>}
                      </div>
                    )}
                  </div>
                </div>
              </Tilt>
            </button>
          );
        })}
      </div>
      <div className="relative z-[3] mt-6 flex items-center justify-center gap-4">
        <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="press grid h-10 w-10 place-items-center rounded-full bg-ivory text-[#4d6640] shadow-md ring-2 ring-gold">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg>
        </button>
        <div className="flex gap-2">
          {d.gallery.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => { setTouched(true); setActive(i); }}
              aria-label={`Photo ${i + 1}`}
              className={`h-2.5 rounded-full transition-all ${i === active ? 'w-7 bg-[#6f8a5a]' : 'w-2.5 bg-gold/60'}`}
            />
          ))}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next photo" className="press grid h-10 w-10 place-items-center rounded-full bg-ivory text-[#4d6640] shadow-md ring-2 ring-gold">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M8 4l6 6-6 6" /></svg>
        </button>
      </div>
    </section>
  );
}

/** Advances the coverflow every 4 s until the guest takes over. */
function useAutoAdvance(enabled: boolean, step: () => void) {
  const saved = useRef(step);
  saved.current = step;
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => saved.current(), 4000);
    return () => clearInterval(id);
  }, [enabled]);
}

// ------------------------------------------------------------------ before you arrive

export function BeforeYouArrive({ section }: MeSectionProps) {
  const { d, payload } = useMe();
  if (!d.beforeYouArrive.length) return null;
  const body = interpolate(section.body, payload.values);
  return (
    <section className="lace-sides relative px-9 pb-8 pt-12 text-center" style={{ background: 'linear-gradient(180deg,var(--sandal),var(--base))' }}>
      <div className="reveal relative z-[3]">
        <Kicker>{text(section, 'subtitle', 'A few gentle notes', payload.values)}</Kicker>
        <Title className="mt-2 !text-[38px]">{text(section, 'title', 'Before You Arrive', payload.values)}</Title>
        <Divider className="mx-auto mt-1 w-40" />
        <p className="mt-3 font-serif text-[16.5px] font-semibold italic text-ink">
          {body || <>A few thoughtful details — all you need to bring is <span className="mark">yourself</span>.</>}
        </p>
      </div>
      <div className="relative z-[3] mt-8 grid grid-cols-2 gap-3">
        {d.beforeYouArrive.map((note, i) => (
          <Tilt key={`${i}-${note.title}`} max={12} className="reveal h-full" style={{ transitionDelay: `${i * 90}ms` }}>
            <div className="relative flex h-full flex-col items-center overflow-hidden rounded-t-[70px] rounded-b-md bg-[#fffdf8] px-3 pb-5 pt-7 shadow-[0_10px_24px_rgba(90,60,10,.12)] ring-1 ring-gold/60">
              <span className="pointer-events-none absolute inset-1.5 rounded-t-[64px] rounded-b-sm ring-1 ring-gold/35" />
              <span className="pop grid h-16 w-16 place-items-center rounded-full bg-gradient-to-b from-[#fff9e8] to-[#efe0bd] shadow-md ring-1 ring-gold">
                <Icon name={note.icon} className="h-11 w-11 text-gold" />
              </span>
              <h3 className="pop-sm mt-3 font-serif text-[18.5px] font-bold leading-tight text-[#4d6640]">{note.title}</h3>
              <p className="mt-2 font-serif text-[14.5px] font-semibold leading-snug text-ink-soft">{note.text}</p>
              {note.map && (
                <a href={d.mapUrl} target="_blank" rel="noreferrer" className="press chip relative mt-3 font-display text-[9px] tracking-[.15em]">OPEN IN MAPS</a>
              )}
            </div>
          </Tilt>
        ))}
      </div>
      <Roses className="relative z-[3] mt-6 w-[70%]" />
    </section>
  );
}

// ------------------------------------------------------------------ RSVP

type Stage = 'idle' | 'form' | 'sending' | 'yes' | 'no';

export function Rsvp({ section, onRsvp }: MeSectionProps & { onRsvp?: (input: RsvpInput) => Promise<void> }) {
  const { d, payload } = useMe();
  const { rsvp, guest } = payload;
  const isPreview = payload.mode !== 'live';
  const responded = !!guest && guest.rsvpStatus !== 'PENDING';
  const [stage, setStage] = useState<Stage>(responded ? (guest!.rsvpStatus === 'DECLINED' ? 'no' : 'yes') : 'idle');
  const [declining, setDeclining] = useState(false);
  const [form, setForm] = useState({
    fullName: guest?.name ?? (payload.mode === 'template' ? d.guestName : ''),
    email: '',
    phone: '',
    guests: Math.max(1, guest?.attendingCount ?? 1),
    message: guest?.rsvpMessage ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<'live' | 'preview' | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const maxParty = Math.max(1, guest ? guest.partySize : rsvp.maxPartySize);
  const canAnswer = rsvp.open && (!!guest || rsvp.allowOpenRsvp || isPreview);
  const needsIdentity = !guest;
  const askEmail = needsIdentity && !isPreview;
  const save = d.events.find((e) => e.icon === 'rings' && e.start) ?? d.events.find((e) => e.start);
  const saveStart = save?.start ?? d.date;
  const saveEnd = save?.start ? save.end : null;
  const saveWhere = [save?.venue || d.venueShort, d.location].filter(Boolean).join(', ');
  const saveTitle = `${d.bride.name} & ${d.groom.name} — ${d.title}`;

  async function send(accepting: boolean, e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    if (askEmail) {
      if (form.fullName.trim().length < 2) return setError('Please enter your full name.');
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Please enter a valid email address.');
    }
    const input: RsvpInput = {
      status: accepting ? 'ACCEPTED' : 'DECLINED',
      ...(payload.guestToken
        ? { guestToken: payload.guestToken }
        : { name: form.fullName.trim(), email: form.email.trim(), ...(form.phone.trim() ? { phone: form.phone.trim() } : {}) }),
      ...(accepting && rsvp.collectAttendingCount ? { attendingCount: Math.min(form.guests, maxParty) } : {}),
      ...(rsvp.collectMessage && form.message.trim() ? { message: form.message.trim() } : {}),
    };
    setStage('sending');
    try {
      if (isPreview || !onRsvp) {
        await new Promise((r) => setTimeout(r, 700));
        setSaved('preview');
      } else {
        await onRsvp(input);
        setSaved('live');
      }
      setStage(accepting ? 'yes' : 'no');
      if (accepting && box.current) {
        const r = box.current.getBoundingClientRect();
        for (let i = 0; i < 3; i++) setTimeout(() => sprinkle(r.left + r.width * (0.2 + 0.3 * i), r.top + 40, 22), i * 180);
      }
    } catch (err) {
      setError(toApiError(err).message);
      setStage('form');
    }
  }

  const decline = () => {
    if (askEmail) {
      setDeclining(true);
      setStage('form');
    } else void send(false);
  };

  const sending = stage === 'sending';
  const firstName = (form.fullName || guest?.name || '').split(' ')[0];

  return (
    <section className="silk lace-sides relative overflow-hidden pb-10 text-center">
      <Garland />
      <HangingLanterns top={70} size={88} />
      <Petals n={8} />
      <Tilt max={5} idle={false} tap={false} glare={false} className="relative z-[3] mx-auto -mt-4 w-[86%]">
      <div className="relative rounded-t-[160px] rounded-b-lg border-2 border-[#b8913f]/70 bg-[#fffdf8]/70 px-5 pb-8 pt-14 shadow-[0_16px_40px_rgba(90,60,10,.15)] backdrop-blur-[1px]">
        <span className="pointer-events-none absolute inset-2 rounded-t-[152px] rounded-b-md border border-[#b8913f]/40" />
        <div ref={box} className="reveal relative">
          <Kicker>{text(section, 'subtitle', 'There is a place for you here', payload.values)}</Kicker>
          <h2 className="foil mt-2 font-script text-[44px] leading-tight">{text(section, 'title', 'Will you join us?', payload.values)}</h2>
          <Divider className="mx-auto mt-3 w-40" />
          <p className="mt-4 font-serif text-[17px] font-semibold leading-snug text-ink">
            {text(section, 'body', 'Under the glow of the lanterns, surrounded by family and duas, our two families take their first step together. We’ve saved you a seat.', payload.values)}
          </p>

          {!canAnswer && (
            <p className="chip mt-6 font-serif text-[14px] italic">{rsvp.reason || 'RSVPs are now closed — please contact the family.'}</p>
          )}

          {canAnswer && stage === 'idle' && (
            <div className="mt-6 flex flex-col items-center gap-3">
              <button type="button" onClick={() => { setDeclining(false); setStage('form'); }} className="press gold-btn rounded-md px-9 py-3.5 font-display text-[12px] font-semibold tracking-[.22em]">
                YES, I&apos;LL BE THERE
              </button>
              <button type="button" onClick={decline} className="press font-serif text-[16px] font-bold italic text-[#4d6640] underline decoration-gold underline-offset-4">
                Sorry, I can&apos;t make it
              </button>
              {d.rsvpDeadline && <p className="chip font-serif text-[14px] italic">Kindly respond by {d.rsvpDeadline}</p>}
            </div>
          )}

          {canAnswer && (stage === 'form' || stage === 'sending') && (
            <form onSubmit={(e) => send(!declining, e)} className="mt-6 space-y-3 text-left" noValidate={!askEmail}>
              {needsIdentity && (
                <>
                  <input className="ivory-input" required aria-label="Full name" placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  {askEmail && (
                    <input className="ivory-input" required type="email" aria-label="Email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  )}
                  <input className="ivory-input" required={!askEmail} type="tel" aria-label="Phone" placeholder="Phone (e.g. +94 77…)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </>
              )}
              {!declining && rsvp.collectAttendingCount && (
                <div className="flex items-center justify-between font-serif text-[17px] font-bold text-ink">
                  Number of guests
                  <span className="flex items-center gap-3">
                    <button type="button" aria-label="Fewer guests" onClick={() => setForm({ ...form, guests: Math.max(1, form.guests - 1) })} className="press h-9 w-9 rounded-full bg-[#fffdf8] text-lg text-[#4d6640] ring-2 ring-gold">−</button>
                    <span key={form.guests} className="flip-in w-5 text-center font-display text-lg">{form.guests}</span>
                    <button type="button" aria-label="More guests" onClick={() => setForm({ ...form, guests: Math.min(maxParty, form.guests + 1) })} className="press h-9 w-9 rounded-full bg-[#fffdf8] text-lg text-[#4d6640] ring-2 ring-gold">+</button>
                  </span>
                </div>
              )}
              {rsvp.collectMessage && (
                <textarea className="ivory-input" rows={3} aria-label="Message" placeholder="Duas for the couple (optional)" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
              )}
              {error && <p role="alert" className="font-serif text-[15px] font-semibold italic text-[#9b2c2c]">{error}</p>}
              <button type="submit" disabled={sending} className="press gold-btn w-full rounded-md py-3.5 font-display text-[12px] font-semibold tracking-[.22em] disabled:opacity-60">
                {sending ? 'SENDING…' : declining ? 'SEND MY REPLY' : 'CONFIRM RSVP'}
              </button>
            </form>
          )}

          {stage === 'yes' && (
            <p className="flip-in mt-6 font-serif text-xl font-bold italic text-[#4d6640]">
              Jazakallahu khairan! We can&apos;t wait to celebrate with you{firstName ? `, ${firstName}` : ''}.
            </p>
          )}
          {stage === 'no' && <p className="mt-6 font-serif text-xl font-bold italic text-[#4d6640]">We&apos;ll miss you — please keep us in your duas.</p>}
          {(stage === 'yes' || stage === 'no') && (
            <>
              {saved === 'preview' && <p className="mt-2 font-serif text-[13px] italic text-ink-soft">Preview only — this reply was not saved.</p>}
              {canAnswer && (rsvp.allowUpdates || isPreview) && (
                <button type="button" onClick={() => { setSaved(null); setStage('idle'); }} className="press mt-2 font-serif text-[15px] font-bold italic text-[#4d6640] underline decoration-gold underline-offset-4">
                  Change my reply
                </button>
              )}
            </>
          )}

          {saveStart && (
            <>
              <p className="mt-9 font-display text-[11px] font-semibold tracking-[.3em] text-[#7a5a1e]">SAVE THE DATE</p>
              <div className="mt-3 flex justify-center gap-3">
                <a
                  href={googleCalendarUrl(saveTitle, saveStart, saveEnd, saveWhere, '')}
                  target="_blank"
                  rel="noreferrer"
                  className="press rounded-md bg-[#fffdf8] px-4 py-2.5 font-serif text-[15px] font-bold text-ink ring-2 ring-gold/80 hover:bg-white"
                >
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={() => downloadIcs(saveTitle, saveStart, saveEnd, saveWhere)}
                  className="press rounded-md bg-[#fffdf8] px-4 py-2.5 font-serif text-[15px] font-bold text-ink ring-2 ring-gold/80 hover:bg-white"
                >
                  Apple / iCal
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      </Tilt>
    </section>
  );
}

// ------------------------------------------------------------------ finale

export function Finale({ section }: MeSectionProps) {
  const { d, payload } = useMe();
  const c = useCountdown(d.date);
  return (
    <section className="lace-sides relative overflow-hidden pb-0 pt-14 text-center" style={{ background: 'linear-gradient(180deg,var(--base),var(--sandal) 60%,#e9dcc3)' }}>
      <LanternScene className="absolute inset-0" />
      <div className="relative z-[3] px-8">
        <div className="reveal">
          <Kicker>{text(section, 'subtitle', 'Every moment brings us closer', payload.values)}</Kicker>
          <h2 className="foil mt-2 font-script text-[56px] leading-tight">{text(section, 'title', 'Until Forever', payload.values)}</h2>
          {d.date &&
            (c.done ? (
              <p className="engrave-lg mt-6 font-serif text-2xl italic">Today is the day!</p>
            ) : (
              <div role="timer" className="mt-6 flex justify-center gap-3 [perspective:400px]">
                <CountTile value={<FlipNumber value={c.days} />} label="Days" />
                <CountTile value={<FlipNumber value={c.hours} />} label="Hours" />
                <CountTile value={<FlipNumber value={c.mins} />} label="Mins" />
                <CountTile value={<FlipNumber value={c.secs} />} label="Secs" />
              </div>
            ))}
          <p className="engrave-lg mt-6 font-serif text-[18px] font-semibold italic">{text(section, 'body', 'To a lifetime of togetherness.', payload.values)}</p>
        </div>
        <div className="gold-line mx-auto my-9 w-2/3" />
        <Tilt max={14} glare={false} className="reveal">
          <Medallion className="spin-slow pop-z mx-auto w-14 text-gold" />
          <p className="foil mt-3 font-script text-[50px] leading-tight">
            {d.bride.name} <span className="font-serif text-3xl italic">&amp;</span> {d.groom.name}
          </p>
          {d.dateLong && <p className="chip mt-2 font-display text-[11px] tracking-[.22em]">{d.dateLong.toUpperCase()}</p>}
          <p className="engrave-lg mt-3 font-serif text-[16px] font-semibold italic">With love, today and always</p>
          <p dir="rtl" lang="ar" className="mt-2 font-arabic text-[28px] font-bold text-accent [text-shadow:0_1px_0_#fff]">{d.closingAr}</p>
          <p className="engrave-lg font-serif text-[15px] italic">{d.closing}</p>
        </Tilt>
        <p className="mt-8 font-display text-[10px] font-semibold tracking-[.25em] text-[#7a5a1e]">CRAFTED WITH LOVE BY INVITEAURA</p>
      </div>
      <Roses className="relative z-[3] mt-2 w-full" />
    </section>
  );
}
