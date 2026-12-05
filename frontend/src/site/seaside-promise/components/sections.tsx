import { AddPhotoButton } from '../../SiteEdit';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { assetUrl } from '../../../services/api/domain';
import { Reveal, Tilt, useSite } from '../../SiteContext';
import { icsFor, interpolate, longDate, mapsEmbedUrl, mapsSearchUrl, str, timeOf } from '../../theme';
import type { SiteSection } from '../../types';
import { googleCalendarUrl, parseWhen, splitDetails, splitVenue } from '../../shared/eventText';
import { useRsvpForm, type RsvpChoice } from '../../shared/useRsvpForm';
import { useCountdown } from '../animations/hooks';
import { useSeaside } from './context';
import { coupleNames, images, list } from './data';
import { Grain, Heading, Icon, SeaBand, WaveLine, type IconName } from './ornaments';

export interface SectionProps { section: SiteSection }
const sid = (s: SiteSection) => `s-${s.id}`;

// ================================================================= INVITATION

export function InvitationSection({ section }: SectionProps) {
  const { values } = useSite();
  const { bride, groom } = coupleNames(values);
  const brideParents = str(values.brideParents);
  const groomParents = str(values.groomParents);
  const message = str(values.message) || interpolate(section.body, values);
  const family = str(values.familyMessage);
  const date = str(values.eventDate);
  const venue = str(values.venue);
  return (
    <section id={sid(section)} data-sp="INTRO" className="sp-section overflow-hidden text-center" style={{ background: 'linear-gradient(180deg, var(--sp-pearl), color-mix(in srgb, var(--sp-sand) 35%, var(--sp-pearl)))' }}>
      <div className="sp-wrap max-w-3xl">
        <Reveal kind="fade"><p className="sp-eyebrow">{interpolate(section.subtitle, values) || 'With love'}</p></Reveal>
        {(brideParents || groomParents) && (
          <Reveal kind="rise" delay={0.1} className="mt-10 grid items-center gap-4 @2xl:grid-cols-[1fr_auto_1fr]">
            <p className="sp-serif text-lg tracking-wide @2xl:text-right" style={{ color: 'var(--sp-teal)' }}>{brideParents}</p>
            {brideParents && groomParents && <p className="sp-script text-3xl" style={{ color: 'var(--sp-gold)' }}>&amp;</p>}
            <p className="sp-serif text-lg tracking-wide @2xl:text-left" style={{ color: 'var(--sp-teal)' }}>{groomParents}</p>
          </Reveal>
        )}
        {(brideParents || groomParents) && (
          <Reveal kind="fade" delay={0.2}><p className="mt-6 text-[0.7rem] tracking-[0.28em] uppercase" style={{ color: 'var(--sp-muted)' }}>request the pleasure of your company at the marriage of</p></Reveal>
        )}
        <Reveal kind="zoom" delay={0.25}>
          <p className="sp-script mt-8 text-6xl @3xl:text-7xl" style={{ color: 'var(--sp-teal)' }}>{bride}{groom && <> <span style={{ color: 'var(--sp-gold)' }}>&amp;</span> {groom}</>}</p>
        </Reveal>
        <WaveLine className="mt-10" />
        {message && <Reveal kind="rise"><p className="sp-serif mx-auto mt-10 max-w-2xl text-2xl leading-relaxed italic @3xl:text-[1.75rem]" style={{ color: 'var(--sp-ink)' }}>{message}</p></Reveal>}
        {family && <Reveal kind="rise" delay={0.1}><p className="sp-body mx-auto mt-6 max-w-xl">{family}</p></Reveal>}
        {(date || venue) && (
          <Reveal kind="fade" delay={0.2}>
            <p className="mt-12 text-[0.7rem] tracking-[0.3em] uppercase" style={{ color: 'var(--sp-teal)' }}>
              {[date && longDate(date), venue].filter(Boolean).join('  ·  ')}
            </p>
          </Reveal>
        )}
      </div>
    </section>
  );
}

// ====================================================================== STORY

function Photo({ src, className = '', label, field, addLabel }: { src?: string; className?: string; label?: string; field?: string; addLabel?: string }) {
  if (src) return <img src={src} alt={label ?? ''} loading="lazy" className={`h-full w-full object-cover ${className}`} />;
  return (
    <div className={`relative h-full w-full ${className}`}>
      <div className="sp-placeholder h-full w-full" aria-hidden="true" />
      {field && <div className="absolute inset-0 flex items-center justify-center"><AddPhotoButton field={field} label={addLabel} /></div>}
    </div>
  );
}

export function StorySection({ section }: SectionProps) {
  const { values } = useSite();
  const story = str(values.story) || interpolate(section.body, values);
  const milestones = list(values.milestones);
  const photo = assetUrl(str(values.storyImage) || null);
  const { both } = coupleNames(values);
  if (!story && !milestones.length) return null;
  return (
    <section id={sid(section)} data-sp="STORY" className="sp-section" style={{ background: 'var(--sp-pearl)' }}>
      <div className="sp-wrap">
        <Heading eyebrow={interpolate(section.subtitle, values) || 'How it began'} title={interpolate(section.title, values) || 'Our story'} />
        {story && (
          <div className="grid items-center gap-12 @3xl:grid-cols-[5fr_6fr] @3xl:gap-20">
            <Reveal kind="slide">
              <Tilt max={10}>
                <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-t-[999px] border p-2" style={{ borderColor: 'var(--sp-line)' }}>
                  <div className="h-full overflow-hidden rounded-t-[999px]"><Photo src={photo} label={both} field="storyImage" addLabel="Add story photo" /></div>
                </div>
              </Tilt>
            </Reveal>
            <Reveal kind="rise" delay={0.15}>
              <p className="sp-serif text-3xl leading-snug italic @3xl:text-4xl" style={{ color: 'var(--sp-teal)' }}>“{story.split(/(?<=[.!?])\s/)[0]}”</p>
              {story.split(/(?<=[.!?])\s/).length > 1 && <p className="sp-body mt-6 text-[1.02rem]">{story.split(/(?<=[.!?])\s/).slice(1).join(' ')}</p>}
            </Reveal>
          </div>
        )}
        {milestones.length > 0 && (
          <ol className="sp-timeline mt-24 space-y-14">
            {milestones.map((m, i) => {
              const right = i % 2 === 1;
              const img = assetUrl(str(m.image) || null);
              return (
                <li key={i} className="relative grid gap-4 pl-12 @3xl:grid-cols-2 @3xl:gap-20 @3xl:pl-0">
                  <span className="sp-dot absolute top-1 left-0 @3xl:left-1/2 @3xl:-translate-x-1/2" aria-hidden="true" />
                  <Reveal kind={right ? 'rise' : 'slide'} className={`${right ? '@3xl:col-start-2' : '@3xl:text-right'}`}>
                    <p className="sp-eyebrow">{m.time}</p>
                    <h3 className="sp-serif mt-2 text-3xl" style={{ color: 'var(--sp-teal)' }}>{m.title}</h3>
                    {m.description && <p className="sp-body mt-2">{m.description}</p>}
                    {img && <div className={`mt-5 aspect-[4/3] w-full max-w-xs overflow-hidden ${right ? '' : '@3xl:ml-auto'}`}><Photo src={img} label={str(m.title)} /></div>}
                  </Reveal>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

// ===================================================================== EVENTS

function Detail({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex-none" style={{ color: 'var(--sp-gold-soft)' }}><Icon name={icon} className="h-4 w-4" /></span>
      <div>{children}</div>
    </div>
  );
}

export function EventsSection({ section }: SectionProps) {
  const { values } = useSite();
  const { both } = coupleNames(values);
  let items = list(values.events);
  if (!items.length) items = list(values.schedule);
  if (!items.length && (values.eventDate || values.venue)) {
    const d = str(values.eventDate);
    items = [{ title: 'Wedding Ceremony', time: d ? `${longDate(d)} · ${timeOf(d)}${values.endDate ? ` – ${timeOf(str(values.endDate))}` : ''}` : '', subtitle: [str(values.venue), str(values.venueAddress)].filter(Boolean).join(' — ') }];
  }
  if (!items.length) return null;
  return (
    <section id={sid(section)} data-sp="EVENTS" className="sp-section overflow-hidden" style={{ background: 'linear-gradient(180deg, var(--sp-deep), var(--sp-teal))', color: 'var(--sp-pearl)' }}>
      <div className="sp-wrap">
        <Heading light eyebrow={interpolate(section.subtitle, values) || 'The celebrations'} title={interpolate(section.title, values) || 'Wedding events'} />
        <div className={`grid gap-6 ${items.length > 1 ? '@3xl:grid-cols-2' : 'mx-auto max-w-xl'} ${items.length > 2 ? '@5xl:grid-cols-3' : ''}`}>
          {items.map((e, i) => {
            const when = parseWhen(str(e.time));
            const { venue, address } = splitVenue(str(e.subtitle));
            const { lead, extra } = splitDetails(str(e.description));
            const location = [venue, address].filter(Boolean).join(', ');
            const title = `${str(e.title)}${both ? ` – ${both}` : ''}`;
            return (
              <Reveal key={i} kind="rise" delay={i * 0.12}>
                <Tilt max={12} className="h-full">
                  <article className="relative flex h-full flex-col border p-7 @xl:p-9" style={{ borderColor: 'color-mix(in srgb, var(--sp-gold) 45%, transparent)', background: 'color-mix(in srgb, var(--sp-pearl) 5%, transparent)', backdropFilter: 'blur(2px)' }}>
                    <div className="flex items-baseline justify-between gap-4 border-b pb-5" style={{ borderColor: 'color-mix(in srgb, var(--sp-gold) 30%, transparent)' }}>
                      <h3 className="sp-serif text-3xl leading-tight">{str(e.title)}</h3>
                      {when.badge && (
                        <p className="flex-none text-right">
                          <span className="sp-serif block text-4xl leading-none" style={{ color: 'var(--sp-gold-soft)' }}>{when.badge.day}</span>
                          <span className="text-[0.6rem] tracking-[0.3em] uppercase opacity-75">{when.badge.month}</span>
                        </p>
                      )}
                    </div>
                    {lead && <p className="mt-5 leading-relaxed opacity-85">{lead}</p>}
                    <div className="mt-6 space-y-3 text-[0.9rem] opacity-90">
                      {when.badge && <Detail icon="calendar">{when.badge.weekday}</Detail>}
                      {when.timeLine && <Detail icon="clock">{when.timeLine}</Detail>}
                      {venue && <Detail icon="pin"><p className="font-medium">{venue}</p>{address && <p className="opacity-80">{address}</p>}</Detail>}
                      {extra.map((line, n) => {
                        const dress = /^dress\s*:/i.test(line);
                        return <Detail key={n} icon={dress ? 'hanger' : 'star'}>{dress ? line.replace(/^dress\s*:/i, '').trim() : line.replace(/^\w+\s*:\s*/, '')}</Detail>;
                      })}
                    </div>
                    <div className="mt-auto flex flex-wrap gap-2 pt-8">
                      {location && <a className="sp-btn sp-btn-gold min-h-10! px-4!" href={mapsSearchUrl(location)} target="_blank" rel="noreferrer">Directions</a>}
                      {when.start && <a className="sp-btn sp-btn-light min-h-10! px-4!" href={googleCalendarUrl(title, when.start, when.end, location, lead)} target="_blank" rel="noreferrer">Google</a>}
                      {when.start && <a className="sp-btn sp-btn-light min-h-10! px-4!" href={icsFor(title, when.start.toISOString(), when.end?.toISOString(), location)} download={`${str(e.title).replace(/\s+/g, '-') || 'event'}.ics`}>.ics</a>}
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

// ============================================================ GUEST INFORMATION

export function GuestInfoSection({ section }: SectionProps) {
  const { values } = useSite();
  const items: { icon: IconName; title: string; text: string }[] = [
    { icon: 'hanger' as const, title: 'Dress code', text: [str(values.dressCode), str(values.dressCodeNote)].filter(Boolean).join('. ') },
    { icon: 'shell' as const, title: 'Etiquette', text: str(values.etiquette) },
    { icon: 'plate' as const, title: 'Food', text: str(values.foodNote) },
    { icon: 'star' as const, title: 'Good to know', text: str(values.specialNotes) || interpolate(section.body, values) },
  ].filter((i) => i.text);
  if (!items.length) return null;
  return (
    <section id={sid(section)} data-sp="DRESS_CODE" className="sp-section" style={{ background: 'color-mix(in srgb, var(--sp-sand) 30%, var(--sp-pearl))' }}>
      <div className="sp-wrap">
        <Heading eyebrow={interpolate(section.subtitle, values) || 'Good to know'} title={interpolate(section.title, values) || 'Guest information'} />
        <div className={`grid gap-x-12 gap-y-14 @2xl:grid-cols-2 ${items.length > 2 ? '@5xl:grid-cols-4' : ''}`}>
          {items.map((it, i) => (
            <Reveal key={it.title} kind="rise" delay={i * 0.1}>
              <Tilt max={12} className="h-full">
                <div className="h-full rounded-2xl border-t px-4 pt-8 pb-6" style={{ borderColor: 'var(--sp-line)', background: 'color-mix(in srgb, var(--sp-pearl) 55%, transparent)' }}>
                  <span className="s-pop flex h-12 w-12 items-center justify-center rounded-full border" style={{ borderColor: 'var(--sp-line)', color: 'var(--sp-teal)' }}><Icon name={it.icon} className="h-5 w-5" /></span>
                  <h3 className="sp-serif s-pop-sm mt-6 text-2xl" style={{ color: 'var(--sp-teal)' }}>{it.title}</h3>
                  <p className="sp-body mt-3">{it.text}</p>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ==================================================================== GALLERY

export function GallerySection({ section }: SectionProps) {
  const { values } = useSite();
  const { overlayRoot, embedded } = useSeaside();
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
      <div role="dialog" aria-modal="true" aria-label="Photo" className={`sp-lightbox ${embedded ? 'absolute' : 'fixed'} inset-0 z-50 flex items-center justify-center p-4`} style={{ background: 'color-mix(in srgb, var(--sp-deep) 92%, transparent)' }} onClick={() => setActive(null)}>
        <figure className="flex max-h-full max-w-5xl flex-col items-center" onClick={(e) => e.stopPropagation()}>
          <motion.img key={active} src={pics[active]} alt="" className="max-h-[75vh] max-w-full object-contain" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} />
          <div className="mt-5 flex gap-2">
            <button type="button" className="sp-btn sp-btn-light" onClick={() => setActive((active - 1 + pics.length) % pics.length)}>Previous</button>
            <button type="button" className="sp-btn sp-btn-light" onClick={() => setActive(null)}>Close</button>
            <button type="button" className="sp-btn sp-btn-light" onClick={() => setActive((active + 1) % pics.length)}>Next</button>
          </div>
        </figure>
      </div>,
      overlayRoot.current)
    : null;

  return (
    <section id={sid(section)} data-sp="GALLERY" className="sp-section" style={{ background: 'var(--sp-pearl)' }}>
      <div className="sp-wrap">
        <Heading eyebrow={interpolate(section.subtitle, values) || 'Gallery'} title={interpolate(section.title, values) || 'Moments'} />
        {pics.length ? (
          <div className="columns-2 gap-3 @3xl:columns-3 @3xl:gap-5">
            {pics.map((src, i) => (
              <Reveal key={src + i} kind="rise" delay={(i % 3) * 0.1} className="mb-3 break-inside-avoid @3xl:mb-5">
                <button type="button" onClick={() => setActive(i)} className="sp-gallery-item block w-full overflow-hidden" aria-label={`Open photo ${i + 1}`}>
                  <img src={src} alt="" loading="lazy" className="w-full" />
                </button>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @3xl:gap-5">
            {['aspect-[3/4]', 'aspect-[3/4] @3xl:translate-y-10', 'aspect-[3/4] col-span-2 @3xl:col-span-1'].map((cls, i) => (
              <Reveal key={i} kind="rise" delay={i * 0.12}><div className={`overflow-hidden ${cls}`}><Photo field={i === 0 ? 'gallery' : undefined} addLabel="Add photos" /></div></Reveal>
            ))}
            <p className="sp-body col-span-2 mt-6 text-center @3xl:col-span-3 @3xl:mt-16">Photographs from our celebration will be shared here.</p>
          </div>
        )}
        {pics.length > 0 && <div className="mt-8 text-center"><AddPhotoButton field="gallery" label="Add more photos" /></div>}
      </div>
      {lightbox}
    </section>
  );
}

// ===================================================================== VENUE

export function VenueSection({ section }: SectionProps) {
  const { values } = useSite();
  const venue = str(values.venue);
  const address = str(values.venueAddress);
  const date = str(values.eventDate);
  const end = str(values.endDate);
  if (!venue && !address) return null;
  const query = [venue, address].filter(Boolean).join(', ');
  const directions = str(values.mapUrl) || mapsSearchUrl(query);
  const showMap = section.config?.showMap !== false;
  return (
    <section id={sid(section)} data-sp="LOCATION" className="sp-section" style={{ background: 'color-mix(in srgb, var(--sp-turq) 8%, var(--sp-pearl))' }}>
      <div className="sp-wrap">
        <div className={`grid items-center gap-12 ${showMap ? '@4xl:grid-cols-[2fr_3fr]' : ''}`}>
          <div>
            <Heading align="left" eyebrow={interpolate(section.subtitle, values) || 'Getting there'} title={interpolate(section.title, values) || 'The venue'} />
            <Reveal kind="rise">
              <p className="sp-serif text-3xl" style={{ color: 'var(--sp-teal)' }}>{venue}</p>
              {address && <p className="sp-body mt-2 whitespace-pre-line">{address}</p>}
              {date && (
                <div className="mt-8 space-y-2 text-[0.9rem]" style={{ color: 'var(--sp-ink)' }}>
                  <p className="flex items-center gap-3"><span style={{ color: 'var(--sp-gold)' }}><Icon name="calendar" className="h-4 w-4" /></span>{longDate(date)}</p>
                  <p className="flex items-center gap-3"><span style={{ color: 'var(--sp-gold)' }}><Icon name="clock" className="h-4 w-4" /></span>{timeOf(date)}{end ? ` – ${timeOf(end)}` : ''}</p>
                </div>
              )}
              <div className="mt-10 flex flex-wrap gap-3">
                <a className="sp-btn" href={directions} target="_blank" rel="noreferrer"><Icon name="pin" className="h-4 w-4" /> Get directions</a>
                {date && <a className="sp-btn sp-btn-line" href={icsFor(str(values.title) || 'Our wedding', date, end || null, query)} download="wedding.ics">Add to calendar</a>}
              </div>
            </Reveal>
          </div>
          {showMap && (
            <Reveal kind="fade" delay={0.15}>
              <div className="sp-frame p-2">
                <iframe title={`Map of ${venue || 'the venue'}`} src={mapsEmbedUrl(query)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="block aspect-[4/3] w-full border-0 grayscale-[30%] sepia-[15%]" />
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}

// ================================================================= COUNTDOWN

export function CountdownSection({ section }: SectionProps) {
  const { values } = useSite();
  const date = str(values.eventDate);
  const t = useCountdown(date);
  if (!t) return null;
  return (
    <section id={sid(section)} data-sp="COUNTDOWN" className="sp-section relative overflow-hidden text-center" style={{ background: 'linear-gradient(180deg, color-mix(in srgb, var(--sp-sunset) 85%, #fff) 0%, var(--sp-sunset) 35%, var(--sp-turq) 100%)', color: '#fff' }}>
      <div className="pointer-events-none absolute top-[10%] left-1/2 aspect-square w-64 -translate-x-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgb(255 246 222 / .8), transparent 65%)' }} aria-hidden="true" />
      <div className="sp-wrap pb-10">
        <Reveal kind="fade"><p className="sp-eyebrow" style={{ color: '#fff' }}>{interpolate(section.subtitle, values) || 'Counting down'}</p></Reveal>
        <Reveal kind="rise"><h2 className="sp-script mt-4 text-5xl @3xl:text-6xl">{interpolate(section.title, values) || 'Until we say yes'}</h2></Reveal>
        {t.done ? (
          <p className="sp-serif mt-10 text-3xl italic">Today is the day.</p>
        ) : (
          <Reveal kind="zoom" className="mx-auto mt-12 grid max-w-3xl grid-cols-4 divide-x divide-white/35">
            {([[t.days, 'Days'], [t.hours, 'Hours'], [t.minutes, 'Minutes'], [t.seconds, 'Seconds']] as const).map(([n, l]) => (
              <Tilt key={l} max={18} glare={false} className="px-2">
                <div className="sp-serif s-pop text-5xl tabular-nums @3xl:text-7xl">{String(n).padStart(2, '0')}</div>
                <div className="mt-2 text-[0.55rem] tracking-[0.3em] uppercase @xl:text-[0.62rem]">{l}</div>
              </Tilt>
            ))}
          </Reveal>
        )}
        {date && <p className="mt-10 text-[0.7rem] tracking-[0.3em] uppercase opacity-90">{longDate(date)}</p>}
      </div>
      <SeaBand />
    </section>
  );
}

// ======================================================================= RSVP

const CHOICES: [RsvpChoice, string][] = [['ACCEPTED', 'Joyfully accepts'], ['DECLINED', 'Regretfully declines']];

export function RsvpSection({ section }: SectionProps) {
  const { payload, values, onRsvp, reduceMotion } = useSite();
  const r = useRsvpForm(payload, onRsvp);
  const { bride, groom } = coupleNames(values);
  const deadline = r.rsvp.deadline ? longDate(r.rsvp.deadline) : null;
  const onSubmit = (e: FormEvent) => r.submit(e, { declined: 'We will miss you, and we are grateful you let us know.', saved: 'Your reply has been saved. We cannot wait to celebrate with you.' });
  const err = (k: string) => r.errors[k] ? <p className="sp-error" role="alert">{r.errors[k]}</p> : null;

  return (
    <section id={sid(section)} data-sp="RSVP" className="sp-section relative overflow-hidden" style={{ background: 'linear-gradient(180deg, var(--sp-pearl), var(--sp-sand))' }}>
      <Grain />
      <div className="sp-wrap max-w-2xl">
        <Heading eyebrow={interpolate(section.subtitle, values) || 'Kindly reply'} title={interpolate(section.title, values) || 'Will you join us?'} />
        <Reveal kind="rise">
          <div className="sp-frame px-6 py-10 @xl:px-12 @xl:py-14">
            {payload.guestLinkInvalid && <p className="mb-6 border-l-2 pl-4 text-sm" style={{ borderColor: 'var(--sp-gold)' }}>Your personal link is no longer valid. Please ask the couple for a new one{r.rsvp.allowOpenRsvp ? ', or reply below' : ''}.</p>}
            {r.guest && r.editing && <p className="sp-script mb-2 text-center text-4xl" style={{ color: 'var(--sp-teal)' }}>Dear {r.guest.name},</p>}
            {deadline && r.rsvp.open && r.editing && <p className="mb-10 text-center text-[0.68rem] tracking-[0.28em] uppercase" style={{ color: 'var(--sp-muted)' }}>Please reply by {deadline}</p>}

            {!r.rsvp.open ? (
              <p className="sp-serif text-center text-2xl italic" style={{ color: 'var(--sp-teal)' }}>{r.rsvp.reason}</p>
            ) : !r.canAnswer ? (
              <p className="sp-body text-center">Please reply using the personal invitation link the couple sent you.</p>
            ) : (
              <AnimatePresence mode="wait">
                {!r.editing ? (
                  <motion.div key="done" className="text-center" role="status" initial={reduceMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border" style={{ borderColor: 'var(--sp-gold)', color: 'var(--sp-gold)' }}><Icon name="heart" className="h-6 w-6" /></span>
                    <p className="sp-script mt-5 text-5xl" style={{ color: 'var(--sp-teal)' }}>{r.status === 'DECLINED' ? 'You will be missed' : 'Thank you'}</p>
                    {r.status === 'ACCEPTED' && r.rsvp.collectAttendingCount && <p className="sp-body mt-3">{r.count} {r.count === 1 ? 'guest' : 'guests'} · we look forward to seeing you by the sea.</p>}
                    {r.done && <p className="sp-body mt-3">{r.done}</p>}
                    {(r.rsvp.allowUpdates || r.isPreview) && <button type="button" className="sp-btn sp-btn-line mt-8" onClick={r.startEditing}>Change my reply</button>}
                  </motion.div>
                ) : (
                  <motion.form key="form" onSubmit={onSubmit} noValidate className="space-y-8" initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {r.errors.form && <p role="alert" className="border-l-2 pl-4 text-sm" style={{ borderColor: '#a3341f', color: '#a3341f' }}>{r.errors.form}</p>}
                    {r.needsIdentity && (
                      <div className="grid gap-8 @xl:grid-cols-2">
                        <div className="@xl:col-span-2">
                          <label htmlFor="sp-name" className="sp-label">Guest name</label>
                          <input id="sp-name" className="sp-input" value={r.form.name} onChange={(e) => r.setField('name', e.target.value)} autoComplete="name" placeholder="Your full name" />
                          {err('name')}
                        </div>
                        <div>
                          <label htmlFor="sp-email" className="sp-label">Email</label>
                          <input id="sp-email" type="email" className="sp-input" value={r.form.email} onChange={(e) => r.setField('email', e.target.value)} autoComplete="email" placeholder="you@example.com" />
                          {err('email')}
                        </div>
                        <div>
                          <label htmlFor="sp-phone" className="sp-label">Phone (optional)</label>
                          <input id="sp-phone" className="sp-input" inputMode="tel" value={r.form.phone} onChange={(e) => r.setField('phone', e.target.value)} autoComplete="tel" placeholder="+94 77 123 4567" />
                          {err('phone')}
                        </div>
                      </div>
                    )}
                    <fieldset>
                      <legend className="sp-label">Will you attend?</legend>
                      <div className="mt-2 grid gap-3 @xl:grid-cols-2" role="radiogroup">
                        {CHOICES.map(([value, label]) => {
                          const on = r.status === value;
                          return (
                            <button key={value} type="button" role="radio" aria-checked={on} onClick={() => r.setStatus(value)}
                              className="min-h-12 border px-4 text-[0.72rem] font-semibold tracking-[0.2em] uppercase transition-colors"
                              style={{ borderColor: on ? 'var(--sp-teal)' : 'var(--sp-line)', background: on ? 'var(--sp-teal)' : 'transparent', color: on ? 'var(--sp-pearl)' : 'var(--sp-teal)' }}>
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      {err('status')}
                    </fieldset>
                    {r.status === 'ACCEPTED' && r.rsvp.collectAttendingCount && (
                      <div>
                        <label htmlFor="sp-count" className="sp-label">Number of guests{r.maxParty > 1 ? ` (up to ${r.maxParty})` : ''}</label>
                        <select id="sp-count" className="sp-input" value={r.count} onChange={(e) => r.setCount(Number(e.target.value))}>
                          {Array.from({ length: r.maxParty }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}</option>)}
                        </select>
                        {err('attendingCount')}
                      </div>
                    )}
                    {r.status !== 'DECLINED' && r.rsvp.collectDietary && (
                      <div>
                        <label htmlFor="sp-diet" className="sp-label">Dietary requirements (optional)</label>
                        <input id="sp-diet" className="sp-input" maxLength={300} value={r.form.dietary} onChange={(e) => r.setField('dietary', e.target.value)} placeholder="e.g. vegetarian, nut allergy" />
                      </div>
                    )}
                    {r.rsvp.collectMessage && (
                      <div>
                        <label htmlFor="sp-msg" className="sp-label">Message to {bride && groom ? `${bride} & ${groom}` : 'the couple'}</label>
                        <textarea id="sp-msg" rows={3} maxLength={500} className="sp-input resize-none" value={r.form.message} onChange={(e) => r.setField('message', e.target.value)} />
                      </div>
                    )}
                    <button type="submit" className="sp-btn w-full" disabled={r.busy}>{r.busy ? 'Sending…' : 'Send reply'}</button>
                    {r.isPreview && <p className="text-center text-xs" style={{ color: 'var(--sp-muted)' }}>Preview — replies are not saved.</p>}
                  </motion.form>
                )}
              </AnimatePresence>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ======================================================================== FAQ

export function FaqSection({ section }: SectionProps) {
  const { values } = useSite();
  const faqs = list(values.faqs);
  if (!faqs.length) return null;
  return (
    <section id={sid(section)} data-sp="FAQ" className="sp-section" style={{ background: 'var(--sp-pearl)' }}>
      <div className="sp-wrap max-w-3xl">
        <Heading eyebrow={interpolate(section.subtitle, values) || 'Before you go'} title={interpolate(section.title, values) || 'Questions & answers'} />
        <Reveal kind="rise">
          <div className="border-t" style={{ borderColor: 'var(--sp-line)' }}>
            {faqs.map((q, i) => (
              <details key={i} className="group border-b py-6" style={{ borderColor: 'var(--sp-line)' }}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6">
                  <span className="sp-serif text-xl @3xl:text-2xl" style={{ color: 'var(--sp-teal)' }}>{q.title}</span>
                  <span className="text-2xl transition-transform duration-500 group-open:rotate-45" style={{ color: 'var(--sp-gold)' }} aria-hidden="true">+</span>
                </summary>
                <p className="sp-faq-answer sp-body mt-3 max-w-2xl">{q.description}</p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ===================================================================== FOOTER

export function FooterSection({ section }: SectionProps) {
  const { values } = useSite();
  const { both } = coupleNames(values);
  const date = str(values.eventDate);
  const closing = interpolate(section.body, values) || str(values.closingMessage);
  const name = str(values.contactName);
  const phone = str(values.contactPhone);
  const email = str(values.contactEmail);
  return (
    <footer id={sid(section)} data-sp="FOOTER" className="relative overflow-hidden px-6 pt-24 pb-36 text-center" style={{ background: 'var(--sp-deep)', color: 'var(--sp-pearl)' }}>
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} className="sp-glint" style={{ left: `${(i * 37) % 100}%`, top: `${10 + ((i * 53) % 60)}%`, animationDelay: `${(i * 0.7) % 5}s` }} aria-hidden="true" />
      ))}
      <div className="sp-wrap max-w-2xl">
        <Reveal kind="fade"><p className="sp-eyebrow" style={{ color: 'var(--sp-gold-soft)' }}>{interpolate(section.title, values) || 'With love'}</p></Reveal>
        <Reveal kind="zoom"><p className="sp-script mt-6 text-6xl @3xl:text-7xl">{both}</p></Reveal>
        {date && <p className="mt-5 text-[0.7rem] tracking-[0.32em] uppercase opacity-80">{longDate(date)}</p>}
        <WaveLine light className="mt-10" />
        {closing && <Reveal kind="rise"><p className="sp-serif mx-auto mt-10 max-w-xl text-2xl leading-relaxed italic opacity-90">{closing}</p></Reveal>}
        {(name || phone || email) && (
          <Reveal kind="rise" className="mt-14">
            <p className="sp-eyebrow" style={{ color: 'var(--sp-gold-soft)' }}>Family contact</p>
            {name && <p className="sp-serif mt-3 text-xl">{name}</p>}
            <div className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm opacity-85">
              {phone && <a className="inline-flex items-center gap-2 hover:opacity-100" href={`tel:${phone.replace(/[^\d+]/g, '')}`}><Icon name="phone" className="h-4 w-4" />{phone}</a>}
              {email && <a className="inline-flex items-center gap-2 break-all hover:opacity-100" href={`mailto:${email}`}><Icon name="mail" className="h-4 w-4" />{email}</a>}
            </div>
          </Reveal>
        )}
        {str(values.hashtag) && <p className="mt-12 text-sm tracking-[0.2em]" style={{ color: 'var(--sp-gold-soft)' }}>{str(values.hashtag)}</p>}
      </div>
      <SeaBand className="opacity-60" />
    </footer>
  );
}
