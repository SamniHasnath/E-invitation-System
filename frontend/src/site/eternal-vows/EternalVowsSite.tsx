/**
 * Eternal Vows — Realistic 3D Wedding Template with Auto-Anime Couple Portraits.
 *
 * Tech stack integrated:
 *  - Three.js + React Three Fiber + React Three Drei (PBR wedding rings, crystal arch, Lightformers, Sparkles, optional GLB/Spline)
 *  - GSAP + GSAP ScrollTrigger (scroll-linked 3D camera + staggered section choreography)
 *  - Lenis (smooth inertial scrolling)
 *  - Framer Motion (envelope & gallery modal transitions)
 *  - Lottie (wax seal & section divider flourishes)
 *  - CSS 3D Transforms (hinged 3D envelope + 3D tilt anime portrait frames)
 *  - tsParticles (drifting sakura petals & golden dust motes)
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { SafeLottie } from './SafeLottie';
import { assetUrl } from '../../services/api/domain';
import { SiteContext, useReduced } from '../SiteContext';
import { AddPhotoButton, useCanAdd } from '../SiteEdit';
import { useRsvpForm } from '../shared/useRsvpForm';
import { WeddingMusicPlayer, type WeddingMusicStyle } from '../shared/WeddingMusicPlayer';
import { longDate, resolveTheme, str, timeOf } from '../theme';

type ListItem = { time?: string; title?: string; subtitle?: string; description?: string };
const listOf = (v: unknown): ListItem[] => (Array.isArray(v) ? (v as ListItem[]) : []);
const urlsOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && !!x) : []);
import type { RsvpInput, SitePayload } from '../types';
import { Envelope3D } from './Envelope3D';
import { ParticlesLayer } from './ParticlesLayer';
import { WeddingStage3D } from './WeddingStage3D';
import { FLOURISH_LOTTIE } from './lottieData';
import './eternal-vows.css';

interface EternalVowsSiteProps {
  payload: SitePayload;
  embedded?: boolean;
  onRsvp?: (input: RsvpInput) => Promise<void>;
  openingStorageKey?: string;
  showOpening?: boolean;
}

function PortraitCard3D({
  url,
  title,
  subtitle,
  fieldKey,
}: {
  url: string;
  title: string;
  subtitle: string;
  fieldKey: string;
}) {
  const canAdd = useCanAdd(fieldKey);
  const isAnime = /-anime-/i.test(url);

  if (!url && !canAdd) return null;

  return (
    <div className="ev-3d-stage">
      <div className="ev-3d-card ev-glass relative overflow-hidden rounded-3xl p-3">
        <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#120e1b]">
          {url ? (
            <img src={assetUrl(url)} alt={title} className="h-full w-full object-cover transition duration-700 hover:scale-105" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-xs text-[#f7efe6]/60">
              <span className="mb-2 text-2xl">✨</span>
              <p>Upload a real photo to auto-generate an anime portrait</p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0e0b14] via-transparent to-transparent opacity-80" />
          {isAnime && (
            <span className="absolute left-3 top-3 rounded-full border border-[#f5e6cc]/40 bg-[#140f1d]/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#f5e6cc] backdrop-blur-md">
              ✨ Anime Edition
            </span>
          )}
          {canAdd && (
            <div className="absolute right-3 top-3 z-10">
              <AddPhotoButton field={fieldKey} label={url ? 'Change' : 'Upload / Anime'} />
            </div>
          )}
          <div className="ev-3d-card-inner absolute inset-x-4 bottom-4 text-left">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#e5a9b4]">{subtitle}</p>
            <p className="ev-serif mt-0.5 text-2xl font-semibold text-[#f5e6cc]">{title}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionDivider({ calm }: { calm: boolean }) {
  return (
    <div className="mx-auto my-2 flex items-center justify-center gap-3 opacity-80">
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#f5e6cc]/40" />
      <div className="h-7 w-24">
        <SafeLottie src={FLOURISH_LOTTIE} loop={!calm} autoplay={!calm} />
      </div>
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#f5e6cc]/40" />
    </div>
  );
}

function CountdownBlock({ isoDate }: { isoDate: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, new Date(isoDate).getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  return (
    <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
      {[
        { label: 'Days', val: days },
        { label: 'Hours', val: hours },
        { label: 'Minutes', val: mins },
        { label: 'Seconds', val: secs },
      ].map((u) => (
        <div key={u.label} className="ev-glass rounded-2xl px-4 py-5 text-center">
          <div className="ev-serif ev-foil text-4xl font-semibold sm:text-5xl">{String(u.val).padStart(2, '0')}</div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#e5a9b4]">{u.label}</div>
        </div>
      ))}
    </div>
  );
}

export function EternalVowsSite({
  payload,
  embedded = false,
  onRsvp,
  openingStorageKey,
  showOpening = true,
}: EternalVowsSiteProps) {
  const theme = useMemo(() => resolveTheme(payload.theme), [payload.theme]);
  const values = payload.values;
  const reduce = useReduced();
  const calm = reduce || theme.animation === 'none';

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollProgressRef = useRef(0);

  const opening = payload.sections.find((s) => s.type === 'OPENING');
  const alreadyOpened =
    !!openingStorageKey && typeof sessionStorage !== 'undefined' && sessionStorage.getItem(openingStorageKey) === '1';
  const [opened, setOpened] = useState(!showOpening || !opening || theme.opening === 'none' || alreadyOpened);
  const [musicSignal, setMusicSignal] = useState(0);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const bride = str(values.brideName) || 'Aanya';
  const groom = str(values.groomName) || 'Rohan';
  const eventDate = str(values.eventDate);
  const venue = str(values.venue);
  const venueAddress = str(values.venueAddress);
  const mapUrl = str(values.mapUrl);
  const hashtag = str(values.hashtag);
  const bridePortrait = str(values.bridePortrait) || '/templates/noor-e-nikah/03_bride_portrait.jpg';
  const groomPortrait = str(values.groomPortrait) || '/templates/noor-e-nikah/04_groom_portrait.jpg';
  const storyImage = str(values.storyImage) || '/templates/noor-e-nikah/01_bride_and_groom_hero.jpg';
  const glbModelUrl = str(values.glbModelUrl);
  const splineSceneUrl = str(values.splineSceneUrl);
  const musicUrl = str(values.musicUrl);
  const musicStyle: WeddingMusicStyle = str(values.musicStyle) === 'sufi-strings' ? 'sufi-strings' : 'piano-harp';

  const milestones = listOf(values.milestones);
  const events = listOf(values.events);
  const faqs = listOf(values.faqs);
  const gallery = urlsOf(values.gallery);

  const rsvpForm = useRsvpForm(payload, onRsvp);

  // Lock body scroll while 3D envelope is closed
  useEffect(() => {
    if (embedded || opened) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embedded, opened]);

  // Lenis Smooth Scroll + GSAP ScrollTrigger choreography
  useEffect(() => {
    if (calm) return;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      gsap.registerPlugin(ScrollTrigger);
    }
    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;

    if (!embedded) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      tickerFn = (time: number) => { lenis?.raf(time * 1000); };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    }

    const scroller = embedded ? scrollRef.current ?? undefined : undefined;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: rootRef.current,
        scroller,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });

      gsap.utils.toArray<HTMLElement>('.ev-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 36, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              scroller,
              start: 'top 86%',
              once: true,
            },
          },
        );
      });
    }, rootRef);

    return () => {
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      lenis?.destroy();
    };
  }, [calm, embedded, opened]);

  const handleOpenEnvelope = () => {
    setOpened(true);
    setMusicSignal((n) => n + 1);
    if (openingStorageKey && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(openingStorageKey, '1');
    }
  };

  const vars = {
    '--ev-bg': theme.background || '#0E0B14',
    '--ev-surface': theme.surface || '#181322',
    '--ev-primary': theme.primary || '#F5E6CC',
    '--ev-accent': theme.accent || '#E5A9B4',
    '--ev-text': theme.text || '#F7EFE6',
  } as CSSProperties;

  const hasSection = (type: string) => payload.sections.some((s) => s.type === type);
  const canAddGallery = useCanAdd('gallery');

  const inner = (
    <div ref={rootRef} className="ev-root min-h-screen" style={vars}>
      <ParticlesLayer calm={calm} />
      {!embedded && (
        <WeddingMusicPlayer
          musicUrl={musicUrl}
          style={musicStyle}
          autoStartSignal={musicSignal}
          accentColor={theme.accent || '#E5A9B4'}
        />
      )}

      <AnimatePresence>
        {!opened && (
          <Envelope3D
            bride={bride}
            groom={groom}
            guestName={payload.guest?.name}
            subtitle={opening?.subtitle}
            embedded={embedded}
            onOpen={handleOpenEnvelope}
          />
        )}
      </AnimatePresence>

      {/* HERO WITH REALISTIC 3D STAGE */}
      <section className="relative flex min-h-[92vh] items-center justify-center overflow-hidden px-4 py-24 text-center">
        <WeddingStage3D
          scrollProgressRef={scrollProgressRef}
          glbModelUrl={glbModelUrl}
          splineSceneUrl={splineSceneUrl}
          calm={calm}
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 50% at 50% 50%, rgba(14,11,20,0.18) 0%, rgba(14,11,20,0.75) 100%)',
          }}
        />

        <motion.div
          initial={calm ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-20 mx-auto max-w-3xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#f5e6cc]/30 bg-[#181322]/65 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#e5a9b4] backdrop-blur-md">
            Together Forever {hashtag ? `· ${hashtag}` : ''}
          </span>

          <h1 className="ev-serif ev-foil mt-6 text-5xl font-semibold leading-[1.04] tracking-wide sm:text-7xl md:text-8xl">
            {bride} <span className="text-[#e5a9b4]">&amp;</span> {groom}
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#f7efe6]/85 sm:text-base">
            {str(values.message) ||
              'Two hearts, one timeless promise. Join us under a canopy of starlight and sakura.'}
          </p>

          {(eventDate || venue) && (
            <div className="ev-glass mx-auto mt-8 inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-2 rounded-full px-6 py-3 text-xs font-medium tracking-wider text-[#f5e6cc]">
              {eventDate && <span>{longDate(eventDate)}</span>}
              {eventDate && venue && <span className="text-[#e5a9b4]">✦</span>}
              {venue && <span>{venue}</span>}
            </div>
          )}

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            {hasSection('RSVP') && (
              <a
                href="#ev-rsvp"
                className="rounded-full bg-gradient-to-r from-[#e7c996] to-[#e5a9b4] px-7 py-3 text-xs font-bold uppercase tracking-[0.22em] text-[#140f1d] shadow-lg transition hover:scale-[1.03]"
              >
                RSVP Now
              </a>
            )}
            {hasSection('SCHEDULE') && (
              <a
                href="#ev-schedule"
                className="rounded-full border border-[#f5e6cc]/35 bg-[#181322]/70 px-7 py-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#f5e6cc] backdrop-blur-md transition hover:border-[#e5a9b4]"
              >
                Programme
              </a>
            )}
          </div>
        </motion.div>
      </section>

      {/* ANIME & COUPLE PORTRAIT 3D SHOWCASE */}
      <section className="ev-reveal relative z-20 mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e5a9b4]">The Couple</p>
          <h2 className="ev-serif ev-foil mt-2 text-4xl font-semibold sm:text-5xl">
            {str(values.brideParents) || str(values.groomParents) ? 'With the Blessings of Our Families' : `${bride} & ${groom}`}
          </h2>
          {(str(values.brideParents) || str(values.groomParents)) && (
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#f7efe6]/75">
              {[str(values.brideParents), str(values.groomParents)].filter(Boolean).join('  &  ')}
            </p>
          )}
          <SectionDivider calm={calm} />
        </div>

        {(bridePortrait || groomPortrait || storyImage || useCanAdd('bridePortrait') || useCanAdd('groomPortrait') || useCanAdd('storyImage')) && (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <PortraitCard3D url={bridePortrait} title={bride} subtitle="The Bride" fieldKey="bridePortrait" />
            <PortraitCard3D url={storyImage} title={`${bride} & ${groom}`} subtitle="Together" fieldKey="storyImage" />
            <PortraitCard3D url={groomPortrait} title={groom} subtitle="The Groom" fieldKey="groomPortrait" />
          </div>
        )}
      </section>

      {/* COUNTDOWN */}
      {hasSection('COUNTDOWN') && eventDate && (
        <section className="ev-reveal relative z-20 mx-auto max-w-5xl px-4 py-14 sm:px-6">
          <div className="mb-8 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e5a9b4]">Save the Moment</p>
            <h2 className="ev-serif ev-foil mt-2 text-3xl font-semibold sm:text-4xl">Until We Say I Do</h2>
          </div>
          <CountdownBlock isoDate={eventDate} />
        </section>
      )}

      {/* OUR STORY & MILESTONES */}
      {hasSection('STORY') && (str(values.story) || milestones.length > 0) && (
        <section className="ev-reveal relative z-20 mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e5a9b4]">Our Journey</p>
            <h2 className="ev-serif ev-foil mt-2 text-4xl font-semibold sm:text-5xl">Written in the Stars</h2>
            <SectionDivider calm={calm} />
          </div>

          {str(values.story) && (
            <p className="ev-glass mx-auto mt-6 max-w-3xl rounded-3xl p-7 text-center text-sm leading-relaxed text-[#f7efe6]/85 sm:text-base">
              {str(values.story)}
            </p>
          )}

          {milestones.length > 0 && (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {milestones.map((m, i) => (
                <div key={i} className="ev-glass rounded-2xl p-6 transition hover:-translate-y-1">
                  {m.time && (
                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e5a9b4]">{m.time}</span>
                  )}
                  <h3 className="ev-serif mt-2 text-2xl font-semibold text-[#f5e6cc]">{m.title}</h3>
                  {m.description && <p className="mt-2 text-sm leading-relaxed text-[#f7efe6]/75">{m.description}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SCHEDULE / PROGRAMME */}
      {hasSection('SCHEDULE') && events.length > 0 && (
        <section id="ev-schedule" className="ev-reveal relative z-20 mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e5a9b4]">Wedding Programme</p>
            <h2 className="ev-serif ev-foil mt-2 text-4xl font-semibold sm:text-5xl">The Celebrations</h2>
            <SectionDivider calm={calm} />
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {events.map((ev, idx) => (
              <div key={idx} className="ev-glass flex flex-col justify-between rounded-3xl p-6">
                <div>
                  {ev.time && (
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#e5a9b4]">{ev.time}</p>
                  )}
                  <h3 className="ev-serif mt-2 text-2xl font-semibold text-[#f5e6cc]">{ev.title}</h3>
                  {ev.subtitle && <p className="mt-1 text-xs text-[#f5e6cc]/75">{ev.subtitle}</p>}
                  {ev.description && (
                    <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#f7efe6]/80">{ev.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* GALLERY (INCLUDES ANIME & REAL PHOTOS) */}
      {hasSection('GALLERY') && (gallery.length > 0 || canAddGallery) && (
        <section className="ev-reveal relative z-20 mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col items-center text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e5a9b4]">Moments</p>
            <h2 className="ev-serif ev-foil mt-2 text-4xl font-semibold sm:text-5xl">Anime &amp; Photo Gallery</h2>
            {canAddGallery && (
              <div className="mt-4">
                <AddPhotoButton field="gallery" label="Add / Auto-Anime Photos" />
              </div>
            )}
          </div>

          {gallery.length > 0 && (
            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {gallery.map((u, idx) => (
                <button
                  key={u + idx}
                  type="button"
                  onClick={() => setLightbox(u)}
                  className="ev-3d-stage group relative aspect-[4/5] overflow-hidden rounded-2xl border border-[#f5e6cc]/20 bg-[#181322]"
                >
                  <img
                    src={assetUrl(u)}
                    alt=""
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  {/-anime-/i.test(u) && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-[#140f1d]/80 px-2 py-0.5 text-[10px] font-semibold text-[#f5e6cc] backdrop-blur">
                      ✨ Anime
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* VENUE & GUEST INFO */}
      {(venue || str(values.dressCode) || str(values.etiquette)) && (
        <section className="ev-reveal relative z-20 mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2">
            {(venue || venueAddress) && (
              <div className="ev-glass rounded-3xl p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#e5a9b4]">The Venue</p>
                <h3 className="ev-serif mt-2 text-3xl font-semibold text-[#f5e6cc]">{venue || 'Wedding Conservatory'}</h3>
                {venueAddress && <p className="mt-2 whitespace-pre-line text-sm text-[#f7efe6]/80">{venueAddress}</p>}
                {eventDate && (
                  <p className="mt-3 text-xs text-[#f5e6cc]/75">
                    {longDate(eventDate)} · {timeOf(eventDate)}
                  </p>
                )}
                {mapUrl && (
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#f5e6cc]/35 px-5 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#f5e6cc] transition hover:border-[#e5a9b4]"
                  >
                    Open Map ↗
                  </a>
                )}
              </div>
            )}

            {(str(values.dressCode) || str(values.etiquette) || str(values.foodNote)) && (
              <div className="ev-glass rounded-3xl p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#e5a9b4]">Guest Guide</p>
                <h3 className="ev-serif mt-2 text-3xl font-semibold text-[#f5e6cc]">
                  {str(values.dressCode) || 'Attire & Hospitality'}
                </h3>
                {str(values.dressCodeNote) && (
                  <p className="mt-2 text-sm text-[#f7efe6]/80">{str(values.dressCodeNote)}</p>
                )}
                {str(values.etiquette) && (
                  <p className="mt-3 text-sm text-[#f7efe6]/75">{str(values.etiquette)}</p>
                )}
                {str(values.foodNote) && (
                  <p className="mt-3 text-xs text-[#e5a9b4]">{str(values.foodNote)}</p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* FAQ */}
      {hasSection('FAQ') && faqs.length > 0 && (
        <section className="ev-reveal relative z-20 mx-auto max-w-4xl px-4 py-12 sm:px-6">
          <h2 className="ev-serif ev-foil text-center text-3xl font-semibold sm:text-4xl">Good to Know</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((item, idx) => (
              <div key={idx} className="ev-glass rounded-2xl p-5">
                <h3 className="font-semibold text-[#f5e6cc]">{item.title}</h3>
                {item.description && <p className="mt-1.5 text-sm text-[#f7efe6]/75">{item.description}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* RSVP */}
      {hasSection('RSVP') && (
        <section id="ev-rsvp" className="ev-reveal relative z-20 mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <div className="ev-glass rounded-3xl p-7 sm:p-10">
            <div className="text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e5a9b4]">Kindly Reply</p>
              <h2 className="ev-serif ev-foil mt-2 text-4xl font-semibold">Reserve Your Seat</h2>
              {payload.rsvp.deadline && (
                <p className="mt-2 text-xs text-[#f7efe6]/70">Please respond by {longDate(payload.rsvp.deadline)}</p>
              )}
            </div>

            {!rsvpForm.canAnswer ? (
              <p className="mt-6 text-center text-sm text-[#f7efe6]/75">
                {payload.rsvp.reason || 'RSVPs are currently closed for this invitation.'}
              </p>
            ) : !rsvpForm.editing && rsvpForm.done ? (
              <div className="mt-6 rounded-2xl border border-[#e5a9b4]/35 bg-[#140f1d]/70 p-6 text-center">
                <p className="text-sm font-medium text-[#f5e6cc]">{rsvpForm.done}</p>
                {payload.rsvp.allowUpdates && (
                  <button
                    type="button"
                    onClick={() => rsvpForm.startEditing()}
                    className="mt-4 rounded-full border border-[#f5e6cc]/35 px-5 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#f5e6cc]"
                  >
                    Update Response
                  </button>
                )}
              </div>
            ) : (
              <form
                onSubmit={(e) =>
                  void rsvpForm.submit(e, {
                    declined: 'Thank you for letting us know. We will miss celebrating with you.',
                    saved: 'Your RSVP is confirmed! We cannot wait to celebrate with you.',
                  })
                }
                className="mt-7 space-y-4"
              >
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['ACCEPTED', 'Joyfully Accepts'],
                      ['MAYBE', 'Tentative'],
                      ['DECLINED', 'Regretfully Declines'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => rsvpForm.setStatus(val)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        rsvpForm.status === val
                          ? 'border-[#e5a9b4] bg-[#e5a9b4]/20 text-[#f5e6cc]'
                          : 'border-[#f5e6cc]/20 bg-white/5 text-[#f7efe6]/75 hover:border-[#f5e6cc]/40'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {rsvpForm.errors.status && <p className="text-xs text-rose-300">{rsvpForm.errors.status}</p>}

                {rsvpForm.needsIdentity && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <input
                        value={rsvpForm.form.name}
                        onChange={(e) => rsvpForm.setField('name', e.target.value)}
                        placeholder="Full name *"
                        className="h-11 w-full rounded-xl border border-[#f5e6cc]/25 bg-[#120e1b]/80 px-4 text-sm text-[#f7efe6] outline-none focus:border-[#e5a9b4]"
                      />
                      {rsvpForm.errors.name && <p className="mt-1 text-xs text-rose-300">{rsvpForm.errors.name}</p>}
                    </div>
                    <div>
                      <input
                        type="email"
                        value={rsvpForm.form.email}
                        onChange={(e) => rsvpForm.setField('email', e.target.value)}
                        placeholder="Email address *"
                        className="h-11 w-full rounded-xl border border-[#f5e6cc]/25 bg-[#120e1b]/80 px-4 text-sm text-[#f7efe6] outline-none focus:border-[#e5a9b4]"
                      />
                      {rsvpForm.errors.email && <p className="mt-1 text-xs text-rose-300">{rsvpForm.errors.email}</p>}
                    </div>
                  </div>
                )}

                {rsvpForm.status === 'ACCEPTED' && payload.rsvp.collectAttendingCount && (
                  <div>
                    <label className="mb-1 block text-xs text-[#f7efe6]/75">Number of guests</label>
                    <select
                      value={rsvpForm.count}
                      onChange={(e) => rsvpForm.setCount(Number(e.target.value))}
                      className="h-11 w-full rounded-xl border border-[#f5e6cc]/25 bg-[#120e1b]/80 px-4 text-sm text-[#f7efe6] outline-none focus:border-[#e5a9b4]"
                    >
                      {Array.from({ length: rsvpForm.maxParty }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {payload.rsvp.collectDietary && rsvpForm.status !== 'DECLINED' && (
                  <input
                    value={rsvpForm.form.dietary}
                    onChange={(e) => rsvpForm.setField('dietary', e.target.value)}
                    placeholder="Dietary requirements or allergies (optional)"
                    className="h-11 w-full rounded-xl border border-[#f5e6cc]/25 bg-[#120e1b]/80 px-4 text-sm text-[#f7efe6] outline-none focus:border-[#e5a9b4]"
                  />
                )}

                {payload.rsvp.collectMessage && (
                  <textarea
                    value={rsvpForm.form.message}
                    onChange={(e) => rsvpForm.setField('message', e.target.value)}
                    placeholder="Send a warm wish to the couple (optional)"
                    rows={3}
                    className="w-full rounded-xl border border-[#f5e6cc]/25 bg-[#120e1b]/80 p-3.5 text-sm text-[#f7efe6] outline-none focus:border-[#e5a9b4]"
                  />
                )}

                {rsvpForm.errors.submit && <p className="text-xs text-rose-300">{rsvpForm.errors.submit}</p>}

                <button
                  type="submit"
                  disabled={rsvpForm.busy}
                  className="w-full rounded-full bg-gradient-to-r from-[#e7c996] to-[#e5a9b4] py-3.5 text-xs font-bold uppercase tracking-[0.22em] text-[#140f1d] shadow-lg transition hover:opacity-95 disabled:opacity-60"
                >
                  {rsvpForm.busy ? 'Sending…' : 'Confirm RSVP'}
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer className="relative z-20 border-t border-[#f5e6cc]/15 px-4 py-14 text-center">
        <p className="ev-serif ev-foil text-3xl font-semibold">
          {bride} &amp; {groom}
        </p>
        <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-[#f7efe6]/70">
          {str(values.closingMessage) || 'Thank you for sharing in our joy.'}
        </p>
      </footer>

      {/* LIGHTBOX */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <img src={assetUrl(lightbox)} alt="" className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <SiteContext.Provider
      value={{
        payload,
        theme,
        values,
        scrollRoot: embedded ? scrollRef : null,
        reduceMotion: reduce,
        onRsvp,
        ready: opened,
      }}
    >
      {embedded ? (
        <div ref={scrollRef} className="relative h-full overflow-y-auto overflow-x-hidden">
          {inner}
        </div>
      ) : (
        inner
      )}
    </SiteContext.Provider>
  );
}
