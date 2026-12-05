/**
 * Page sections of the Nikkah Bloom design, one per template section type.
 * All copy comes from the template section (title / subtitle / body, with {{placeholders}})
 * and the invitation values, so admins and customers edit them in the usual editors.
 */
import { AddPhotoButton } from '../SiteEdit';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { googleCalendarUrl } from '../shared/eventText';
import { useRsvpForm, type RsvpChoice } from '../shared/useRsvpForm';
import { icsFor, mapsEmbedUrl, str } from '../theme';
import type { RsvpInput, SiteSection } from '../types';
import { copy, useNb } from './data';
import { ArchCardFrame, Candle, HangingLantern, HeartDivider, NbIcon, QuranAndTasbih, RoseSpray, SPRAY_CORNER, SPRAY_SMALL } from './art';
import { FallingPetals, Tilt, petalBurst, useCountdown } from './motion';

export interface NbSectionProps { section: SiteSection }

// ------------------------------------------------------------------ shared pieces

function Heading({ kicker, title, className = '' }: { kicker?: string; title: string; className?: string }) {
  return (
    <div className={`nb-reveal text-center ${className}`}>
      {kicker && <p className="nb-caps text-[11px] font-semibold text-(--nb-rose)">{kicker}</p>}
      <h2 className="nb-script nb-foil mt-1 text-[clamp(44px,12cqw,68px)] leading-[1.1]">{title}</h2>
      <HeartDivider className="mx-auto mt-1 w-52" />
    </div>
  );
}

function Shell({ id, children, tone = 'jali', className = '', petals = 0 }: { id: string; children: ReactNode; tone?: 'jali' | 'blush'; className?: string; petals?: number }) {
  const { calm } = useNb();
  return (
    <section id={id} data-nb={id} className={`nb-section ${tone === 'jali' ? 'nb-jali' : 'nb-blush-bg'} px-5 py-16 @3xl:py-24 ${className}`}>
      {petals > 0 && !calm && <FallingPetals n={petals} seed={id.length} />}
      <div className="relative mx-auto max-w-5xl">{children}</div>
    </section>
  );
}

/** Ivory card with a gold hairline frame; optional mihrab arch top. */
function IvoryCard({ children, className = '', arch = false }: { children: ReactNode; className?: string; arch?: boolean }) {
  return (
    <div className={`relative ${className}`}>
      {arch ? (
        <ArchCardFrame className="absolute inset-0 h-full w-full drop-shadow-[0_18px_30px_rgba(90,40,60,.18)]" />
      ) : (
        <div className="nb-paper absolute inset-0 rounded-[22px] shadow-[0_18px_34px_-14px_rgba(90,40,60,.28)] ring-1 ring-(--nb-gold)/55">
          <span className="absolute inset-2 rounded-[16px] ring-1 ring-(--nb-gold)/30" />
        </div>
      )}
      <div className={`relative ${arch ? 'px-[9%] pt-[26%] pb-[10%]' : 'p-6 @md:p-8'}`}>{children}</div>
    </div>
  );
}

// ------------------------------------------------------------------ INTRO: the verse + message

export function VerseSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  return (
    <Shell id="intro" tone="blush" petals={8}>
      <div className="nb-reveal mx-auto max-w-2xl text-center">
        <svg viewBox="0 0 60 60" className="mx-auto h-14 w-14 text-(--nb-gold)" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" strokeDasharray="2 5" /><path d="M36 14a16 16 0 1 0 0 32 13 13 0 1 1 0-32Z" fill="currentColor" /></svg>
        <p className="nb-caps mt-3 text-[11px] font-semibold text-(--nb-rose)">{copy(section, 'subtitle', values, 'In the name of Allah')}</p>
        <p lang="ar" dir="rtl" className="nb-arabic mt-5 text-[clamp(22px,6cqw,34px)] leading-[1.9] text-(--nb-gold-dark)">{d.verseArabic}</p>
        <p className="mt-4 text-[clamp(17px,4.6cqw,21px)] leading-relaxed font-semibold text-(--nb-ink) italic">“{d.verseText}”</p>
        <p className="nb-caps mt-2 text-[10.5px] font-semibold text-(--nb-gold-dark)">{d.verseRef}</p>
        {(d.message || section.body) && (
          <>
            <HeartDivider className="mx-auto mt-8 w-52" />
            <p className="mx-auto mt-5 max-w-xl text-[clamp(18px,4.8cqw,22px)] leading-relaxed font-semibold text-(--nb-ink)">{copy(section, 'body', values, d.message)}</p>
          </>
        )}
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ STORY

export function StorySection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  if (!d.story && !d.storyImage) return null;
  return (
    <Shell id="story">
      <Heading kicker={copy(section, 'subtitle', values, 'How it all began')} title={copy(section, 'title', values, 'Our Story')} />
      <div className="mt-12 grid items-center gap-10 @3xl:grid-cols-2">
        <Tilt max={8} className="nb-reveal mx-auto w-[min(78%,340px)]">
          <div className="nb-arch-frame relative overflow-hidden p-[6px] shadow-[0_24px_44px_-18px_rgba(90,40,60,.45)]" style={{ background: 'conic-gradient(from 0deg, var(--nb-gold-dark), var(--nb-gold-light), var(--nb-gold), var(--nb-gold-light), var(--nb-gold-dark))' }}>
            <div className="nb-arch-frame relative aspect-[3/4] overflow-hidden bg-(--nb-blush)">
              {d.storyImage ? (
                <img src={d.storyImage} alt={`${d.bride} and ${d.groom}`} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 nb-sky">
                  <p className="nb-script text-6xl text-white/90 drop-shadow">{d.initials.split('').join(' & ')}</p>
                  <AddPhotoButton field="storyImage" label="Add couple photo" />
                </div>
              )}
            </div>
          </div>
          <RoseSpray spray={SPRAY_SMALL} viewBox="0 0 80 70" className="nb-breathe absolute -bottom-[4%] -left-[10%] z-10 w-[40%]" />
        </Tilt>
        <div className="nb-reveal text-center @3xl:text-left">
          <p className="text-[clamp(18px,4.8cqw,22px)] leading-relaxed font-semibold whitespace-pre-line text-(--nb-ink)">{d.story}</p>
          {d.hashtag && <p className="nb-script nb-rose-foil mt-5 text-4xl">{d.hashtag}</p>}
        </div>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ EVENT_DETAILS

export function DetailsSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  const start = d.date;
  const cards: { icon: 'calendar' | 'clock' | 'pin'; label: string; lines: string[] }[] = [
    { icon: 'calendar', label: 'Date', lines: [d.weekday, d.dayMonthYear] },
    { icon: 'clock', label: 'Time', lines: [d.endTime ? `${d.time} – ${d.endTime}` : d.time, d.timeNote] },
    { icon: 'pin', label: 'Venue', lines: [d.venue, d.address] },
  ];
  return (
    <Shell id="details" tone="blush" petals={6}>
      <Heading kicker={copy(section, 'subtitle', values, 'Save the date')} title={copy(section, 'title', values, 'The Celebration')} />
      <div className="mt-12 grid gap-5 @2xl:grid-cols-3">
        {cards.map((c, i) => (
          <Tilt key={c.label} max={10} className="nb-reveal" style={{ transitionDelay: `${i * 110}ms` }}>
            <IvoryCard className="text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-linear-to-b from-[#fff9ef] to-(--nb-blush) shadow-md ring-1 ring-(--nb-gold)/60">
                <NbIcon name={c.icon} className="h-7 w-7 text-(--nb-rose)" />
              </span>
              <p className="nb-caps mt-4 text-[11px] font-semibold text-(--nb-gold-dark)">{c.label}</p>
              {c.lines.filter(Boolean).map((l, k) => (
                <p key={k} className={k === 0 ? 'mt-1 text-xl font-bold text-(--nb-ink)' : 'text-[17px] font-semibold text-(--nb-ink)/75 italic'}>{l}</p>
              ))}
            </IvoryCard>
          </Tilt>
        ))}
      </div>
      {start && (
        <div className="nb-reveal mt-9 flex flex-wrap justify-center gap-3">
          <a className="nb-btn-ghost" href={googleCalendarUrl(`Nikkah — ${d.pair}`, start, d.end, d.where, '')} target="_blank" rel="noreferrer"><NbIcon name="calendar" className="h-4 w-4" /> Google Calendar</a>
          <a className="nb-btn-ghost" href={icsFor(`Nikkah — ${d.pair}`, start.toISOString(), d.end?.toISOString(), d.where)} download="nikkah.ics"><NbIcon name="calendar" className="h-4 w-4" /> Apple / Outlook</a>
        </div>
      )}
    </Shell>
  );
}

// ------------------------------------------------------------------ SCHEDULE: a gold thread with lanterns

export function ScheduleSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  if (!d.schedule.length) return null;
  return (
    <Shell id="schedule">
      <Heading kicker={copy(section, 'subtitle', values, 'The order of the day')} title={copy(section, 'title', values, 'Programme')} />
      <ol className="relative mx-auto mt-12 max-w-2xl">
        <span className="absolute top-2 bottom-2 left-[27px] w-px bg-linear-to-b from-transparent via-(--nb-gold) to-transparent @2xl:left-1/2" aria-hidden="true" />
        {d.schedule.map((item, i) => {
          const right = i % 2 === 1;
          return (
            <li key={i} className={`nb-reveal relative mb-8 flex items-start gap-5 @2xl:w-1/2 ${right ? '@2xl:ml-auto @2xl:pl-12' : '@2xl:flex-row-reverse @2xl:pr-12 @2xl:text-right'}`} style={{ transitionDelay: `${i * 80}ms` }}>
              <div className={`relative z-10 w-14 shrink-0 @2xl:absolute @2xl:top-0 @2xl:w-12 ${right ? '@2xl:-left-6' : '@2xl:-right-6'}`}>
                <HangingLantern className="w-full" chain={6} delay={-i * 0.8} tassel={false} />
              </div>
              <Tilt max={8} className="flex-1">
                <IvoryCard>
                  {str(item.time) && <p className="nb-caps text-[11px] font-semibold text-(--nb-rose)">{str(item.time)}</p>}
                  <h3 className="mt-1 text-2xl font-bold text-(--nb-ink)">{str(item.title)}</h3>
                  {str(item.description) && <p className="mt-1 text-[17px] leading-snug font-semibold text-(--nb-ink)/75">{str(item.description)}</p>}
                </IvoryCard>
              </Tilt>
            </li>
          );
        })}
      </ol>
    </Shell>
  );
}

// ------------------------------------------------------------------ GALLERY: a 3D ring of arches

export function GallerySection({ section }: NbSectionProps) {
  const { d, values, calm } = useNb();
  const photos = d.gallery;
  const n = Math.max(photos.length, 6);
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const startX = useRef<number | null>(null);
  useEffect(() => {
    if (touched || calm) return;
    const id = setInterval(() => setIndex((i) => i + 1), 3800);
    return () => clearInterval(id);
  }, [touched, calm]);
  const go = (step: number) => { setTouched(true); setIndex((i) => i + step); };
  const radius = Math.round(150 / Math.tan(Math.PI / Math.max(n, 3)));
  const active = ((index % n) + n) % n;
  return (
    <Shell id="gallery" tone="blush" petals={6}>
      <Heading kicker={copy(section, 'subtitle', values, 'Moments we treasure')} title={copy(section, 'title', values, 'Gallery')} />
      <div
        className="nb-ring-stage relative mx-auto mt-12 h-[380px] w-[230px] touch-pan-y select-none"
        onPointerDown={(e) => { startX.current = e.clientX; }}
        onPointerUp={(e) => {
          if (startX.current == null) return;
          const dx = e.clientX - startX.current;
          startX.current = null;
          if (Math.abs(dx) > 30) go(dx < 0 ? 1 : -1);
        }}
      >
        <div className="nb-ring absolute inset-0" style={{ transform: `translateZ(${-radius}px) rotateY(${-index * (360 / n)}deg)` }}>
          {Array.from({ length: n }, (_, i) => (
            <figure key={i} className="nb-arch-frame overflow-hidden p-[5px] shadow-[0_20px_36px_-16px_rgba(90,40,60,.5)]" style={{ transform: `rotateY(${i * (360 / n)}deg) translateZ(${radius}px)`, background: 'linear-gradient(180deg, var(--nb-gold-light), var(--nb-gold-dark))' }}>
              <div className="nb-arch-frame relative h-full overflow-hidden bg-(--nb-blush)">
                {photos[i] ? (
                  <img src={photos[i]} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" draggable={false} />
                ) : (
                  <div className="nb-sky relative flex h-full flex-col items-center justify-end pb-10">
                    <RoseSpray spray={SPRAY_CORNER} className="absolute top-2 left-1/2 w-[70%] -translate-x-1/2" />
                    <p className="nb-script text-3xl text-white drop-shadow">{['Bismillah', 'Alhamdulillah', 'Mashallah', 'Barakallah', 'In shā’ Allāh', 'Ameen'][i % 6]}</p>
                    {i === active && <AddPhotoButton field="gallery" label="Add photos" className="mt-3" />}
                  </div>
                )}
              </div>
            </figure>
          ))}
        </div>
      </div>
      <div className="mt-8 flex items-center justify-center gap-4">
        <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="nb-btn-ghost h-11 w-11 !p-0">‹</button>
        <div className="flex gap-2">
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className={`h-2 rounded-full transition-all ${i === active ? 'w-6 bg-(--nb-rose)' : 'w-2 bg-(--nb-gold)/50'}`} />
          ))}
        </div>
        <button type="button" aria-label="Next photo" onClick={() => go(1)} className="nb-btn-ghost h-11 w-11 !p-0">›</button>
      </div>
      {!photos.length && <p className="mt-4 text-center text-[16px] font-semibold text-(--nb-ink)/70 italic">Photos will be shared after the Nikkah, in shā’ Allāh.</p>}
    </Shell>
  );
}

// ------------------------------------------------------------------ LOCATION

export function VenueSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  const showMap = section.config?.showMap !== false;
  return (
    <Shell id="venue">
      <Heading kicker={copy(section, 'subtitle', values, 'Getting there')} title={copy(section, 'title', values, 'The Venue')} />
      <div className={`mt-12 grid items-center gap-8 ${showMap ? '@3xl:grid-cols-2' : ''}`}>
        <Tilt max={7} className="nb-reveal mx-auto w-full max-w-[400px]">
          <IvoryCard arch className="text-center">
            <NbIcon name="pin" className="mx-auto h-9 w-9 text-(--nb-rose)" />
            <h3 className="mt-2 text-[28px] leading-tight font-bold text-(--nb-ink)">{d.venue}</h3>
            {d.address && <p className="mt-2 text-[17px] font-semibold whitespace-pre-line text-(--nb-ink)/75 italic">{d.address}</p>}
            <HeartDivider className="mx-auto my-5 w-40" />
            <a className="nb-btn" href={d.mapUrl} target="_blank" rel="noreferrer">Get directions</a>
          </IvoryCard>
        </Tilt>
        {showMap && (
          <div className="nb-reveal nb-arch-frame mx-auto aspect-[4/5] w-full max-w-[420px] overflow-hidden p-[5px] shadow-[0_24px_40px_-18px_rgba(90,40,60,.45)]" style={{ background: 'linear-gradient(180deg, var(--nb-gold-light), var(--nb-gold-dark))' }}>
            <iframe title={`Map of ${d.venue}`} src={mapsEmbedUrl(d.where)} className="nb-arch-frame h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
        )}
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ DRESS_CODE

export function DressSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  if (!d.dressCode && !d.dressCodeNote) return null;
  return (
    <Shell id="dress" tone="blush">
      <Heading kicker={copy(section, 'subtitle', values, 'A gentle note')} title={copy(section, 'title', values, 'Dress Code')} />
      <Tilt max={8} className="nb-reveal mx-auto mt-10 max-w-lg">
        <IvoryCard className="text-center">
          <NbIcon name="dress" className="mx-auto h-10 w-10 text-(--nb-rose)" />
          {d.dressCode && <p className="mt-3 text-2xl font-bold text-(--nb-ink)">{d.dressCode}</p>}
          {d.dressCodeNote && <p className="mt-2 text-[17px] leading-snug font-semibold text-(--nb-ink)/75 italic">{d.dressCodeNote}</p>}
          <div className="mt-5 flex justify-center gap-2" aria-hidden="true">
            {['var(--nb-blush)', 'var(--nb-rose-soft)', '#f3e7d3', 'var(--nb-gold-light)', '#dfe6d8'].map((c) => <span key={c} className="h-7 w-7 rounded-full shadow-inner ring-1 ring-(--nb-gold)/40" style={{ background: c }} />)}
          </div>
        </IvoryCard>
      </Tilt>
    </Shell>
  );
}

// ------------------------------------------------------------------ COUNTDOWN

export function CountdownSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  const c = useCountdown(d.date);
  if (!d.date) return null;
  return (
    <section data-nb="countdown" className="nb-section nb-sky relative px-5 py-16 text-center @3xl:py-24">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(70% 60% at 50% 100%, rgb(255 222 196 / .6), transparent 70%)' }} />
      <div className="relative">
        <p className="nb-caps text-[11px] font-semibold text-white/85">{copy(section, 'subtitle', values, 'Counting the blessed days')}</p>
        <h2 className="nb-script mt-1 text-[clamp(44px,12cqw,68px)] leading-[1.1] text-white drop-shadow-[0_2px_10px_rgba(80,30,60,.4)]">{copy(section, 'title', values, 'Until We Say Qubool')}</h2>
        {c.done ? (
          <p className="mt-8 text-3xl font-bold text-white italic">Today is the day — Alhamdulillah!</p>
        ) : (
          <div role="timer" className="mt-10 flex justify-center gap-3 @md:gap-5 [perspective:600px]">
            {c.parts.map(([label, value]) => (
              <div key={label} className="nb-reveal flex flex-col items-center">
                <div className="nb-arch-frame relative grid h-[92px] w-[68px] place-items-center bg-[#fffaf3]/90 pt-4 shadow-[0_16px_30px_-12px_rgba(40,10,40,.55)] ring-2 ring-(--nb-gold-light) @md:h-[112px] @md:w-[84px]">
                  <span key={value} className="nb-flip text-[clamp(26px,7cqw,38px)] font-bold text-(--nb-rose-deep) tabular-nums">{value}</span>
                </div>
                <span className="nb-caps mt-2 text-[10px] font-semibold text-white/90">{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ RSVP

export function RsvpSection({ section, onRsvp }: NbSectionProps & { onRsvp?: (input: RsvpInput) => Promise<void> }) {
  const { d, payload, values, rose } = useNb();
  const f = useRsvpForm(payload, onRsvp);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!f.celebrate || !box.current) return;
    const r = box.current.getBoundingClientRect();
    for (let i = 0; i < 3; i++) setTimeout(() => petalBurst(r.left + r.width * (0.2 + 0.3 * i), r.top + 80, 20, rose), i * 160);
  }, [f.celebrate, rose]);
  const deadline = payload.rsvp.deadline || str(values.rsvpDeadline);
  const deadlineText = deadline && !Number.isNaN(new Date(deadline).getTime()) ? new Date(deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const choices: [RsvpChoice, string][] = [['ACCEPTED', 'Joyfully accept'], ['DECLINED', 'Regretfully decline']];

  return (
    <Shell id="rsvp" petals={8}>
      <Heading kicker={copy(section, 'subtitle', values, deadlineText ? `Kindly reply by ${deadlineText}` : 'Kindly reply')} title={copy(section, 'title', values, 'Will You Join Us?')} />
      <div ref={box} className="nb-reveal mx-auto mt-10 w-full max-w-[460px]">
        <IvoryCard arch>
          <RoseSpray spray={SPRAY_SMALL} viewBox="0 0 80 70" className="absolute top-[6%] -left-[8%] z-10 w-[26%]" />
          {!f.canAnswer ? (
            <p className="text-center text-lg font-semibold text-(--nb-ink) italic">{payload.rsvp.reason || 'RSVPs are now closed — please contact the family.'}</p>
          ) : !f.editing ? (
            <div className="text-center">
              <p className="nb-script nb-rose-foil text-5xl">{f.status === 'DECLINED' ? 'We will miss you' : 'Jazakallah Khair'}</p>
              <p className="mt-3 text-lg font-semibold text-(--nb-ink)">{f.done || (f.status === 'DECLINED' ? 'Thank you for letting us know. Please keep us in your duas.' : 'Your reply is saved. We can’t wait to celebrate with you.')}</p>
              {(payload.rsvp.allowUpdates || f.isPreview) && <button type="button" onClick={f.startEditing} className="nb-btn-ghost mt-5">Change my reply</button>}
            </div>
          ) : (
            <form
              noValidate
              className="space-y-4"
              onSubmit={(e) => f.submit(e, { declined: 'Thank you for letting us know. Please keep us in your duas.', saved: 'Your reply is saved. We can’t wait to celebrate with you.' })}
            >
              {payload.guest && <p className="text-center text-lg font-semibold text-(--nb-ink)">Assalamu Alaikum, <span className="font-bold text-(--nb-rose-deep)">{payload.guest.name}</span></p>}
              <div className="grid grid-cols-2 gap-3" role="group" aria-label="Will you attend?">
                {choices.map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={f.status === value} onClick={() => f.setStatus(value)} className="nb-choice">{label}</button>
                ))}
              </div>
              {f.errors.status && <p role="alert" className="text-center text-sm font-semibold text-[#a23a3a]">{f.errors.status}</p>}
              {f.needsIdentity && (
                <>
                  <Field label="Full name" error={f.errors.name}><input className="nb-input" value={f.form.name} onChange={(e) => f.setField('name', e.target.value)} placeholder="Your full name" autoComplete="name" /></Field>
                  <Field label="Email" error={f.errors.email}><input className="nb-input" type="email" value={f.form.email} onChange={(e) => f.setField('email', e.target.value)} placeholder="you@example.com" autoComplete="email" /></Field>
                  <Field label="Phone (optional)"><input className="nb-input" type="tel" value={f.form.phone} onChange={(e) => f.setField('phone', e.target.value)} placeholder="+94 77 …" autoComplete="tel" /></Field>
                </>
              )}
              {f.status === 'ACCEPTED' && f.rsvp.collectAttendingCount && (
                <div className="flex items-center justify-between rounded-xl bg-white/60 px-4 py-3 ring-1 ring-(--nb-gold)/40">
                  <span className="text-lg font-bold text-(--nb-ink)">Guests attending</span>
                  <span className="flex items-center gap-3">
                    <button type="button" aria-label="Fewer guests" onClick={() => f.setCount(Math.max(1, f.count - 1))} className="nb-btn-ghost h-9 w-9 !p-0 text-lg">−</button>
                    <span key={f.count} className="nb-flip w-6 text-center text-xl font-bold">{f.count}</span>
                    <button type="button" aria-label="More guests" onClick={() => f.setCount(Math.min(f.maxParty, f.count + 1))} className="nb-btn-ghost h-9 w-9 !p-0 text-lg">+</button>
                  </span>
                </div>
              )}
              {f.status !== 'DECLINED' && f.rsvp.collectDietary && (
                <Field label="Dietary needs (optional)"><input className="nb-input" value={f.form.dietary} onChange={(e) => f.setField('dietary', e.target.value)} placeholder="Allergies, vegetarian…" /></Field>
              )}
              {f.rsvp.collectMessage && (
                <Field label="Duas for the couple (optional)"><textarea className="nb-input" rows={3} value={f.form.message} onChange={(e) => f.setField('message', e.target.value)} placeholder="Barakallahu lakuma…" /></Field>
              )}
              {f.errors.form && <p role="alert" className="text-center text-sm font-semibold text-[#a23a3a]">{f.errors.form}</p>}
              <button type="submit" className="nb-btn w-full" disabled={f.busy}>{f.busy ? 'Sending…' : 'Send my reply'}</button>
              {f.isPreview && <p className="text-center text-[13px] text-(--nb-ink)/60 italic">Preview — replies are not saved.</p>}
            </form>
          )}
        </IvoryCard>
      </div>
      {d.contactName && <p className="nb-reveal mt-6 text-center text-[16px] font-semibold text-(--nb-ink)/70 italic">Questions? Reach {d.contactName}.</p>}
    </Shell>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="nb-caps mb-1 block text-[10px] font-semibold text-(--nb-gold-dark)">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-sm font-semibold text-[#a23a3a]">{error}</span>}
    </label>
  );
}

// ------------------------------------------------------------------ GIFTS & CONTACT

export function GiftsSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  const text = copy(section, 'body', values, d.giftInfo);
  if (!text) return null;
  return (
    <Shell id="gifts" tone="blush">
      <Heading kicker={copy(section, 'subtitle', values, 'With gratitude')} title={copy(section, 'title', values, 'Gifts')} />
      <Tilt max={8} className="nb-reveal mx-auto mt-10 max-w-lg">
        <IvoryCard className="text-center">
          <NbIcon name="gift" className="mx-auto h-10 w-10 text-(--nb-rose)" />
          <p className="mt-3 text-[18px] leading-relaxed font-semibold text-(--nb-ink)">{text}</p>
        </IvoryCard>
      </Tilt>
    </Shell>
  );
}

export function ContactSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  if (!d.contactName && !d.contactPhone && !d.contactEmail) return null;
  const wa = d.contactPhone.replace(/[^\d]/g, '');
  return (
    <Shell id="contact">
      <Heading kicker={copy(section, 'subtitle', values, 'We are here to help')} title={copy(section, 'title', values, 'Questions?')} />
      <Tilt max={8} className="nb-reveal mx-auto mt-10 max-w-md">
        <IvoryCard className="text-center">
          {d.contactName && <p className="text-2xl font-bold text-(--nb-ink)">{d.contactName}</p>}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {d.contactPhone && <a className="nb-btn-ghost" href={`tel:${d.contactPhone.replace(/\s+/g, '')}`}><NbIcon name="phone" className="h-4 w-4" /> Call</a>}
            {wa && <a className="nb-btn-ghost" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"><NbIcon name="chat" className="h-4 w-4" /> WhatsApp</a>}
            {d.contactEmail && <a className="nb-btn-ghost" href={`mailto:${d.contactEmail}`}><NbIcon name="mail" className="h-4 w-4" /> Email</a>}
          </div>
        </IvoryCard>
      </Tilt>
    </Shell>
  );
}

// ------------------------------------------------------------------ FOOTER

export function FooterSection({ section }: NbSectionProps) {
  const { d, values } = useNb();
  return (
    <footer data-nb="footer" className="nb-section relative overflow-hidden px-5 pt-16 pb-10 text-center" style={{ background: 'linear-gradient(180deg, var(--nb-ivory), #f6e5da 55%, #efd6c9)' }}>
      <FallingPetals n={8} seed={9} />
      <div className="relative mx-auto max-w-xl">
        <div className="nb-reveal relative mx-auto w-[min(100%,380px)]">
          <svg viewBox="0 0 220 130" className="w-full drop-shadow-[0_10px_18px_rgba(90,40,50,.22)]" aria-hidden="true">
            <path d="M20 14 H200 Q212 14 212 26 V104 Q212 116 200 116 H20 Q8 116 8 104 V26 Q8 14 20 14 Z" fill="#fffaf3" stroke="var(--nb-gold)" strokeWidth="2" />
            <path d="M26 22 H194 Q204 22 204 32 V98 Q204 108 194 108 H26 Q16 108 16 98 V32 Q16 22 26 22 Z" fill="none" stroke="var(--nb-gold)" strokeWidth=".7" strokeDasharray="2 3" />
          </svg>
          <RoseSpray spray={SPRAY_SMALL} bloom viewBox="0 0 80 70" className="absolute -top-[12%] -left-[8%] w-[28%]" />
          <RoseSpray spray={SPRAY_SMALL} bloom viewBox="0 0 80 70" className="absolute -right-[8%] -bottom-[10%] w-[28%] rotate-180" />
          <p className="absolute inset-0 flex items-center justify-center px-[16%] text-[clamp(18px,5cqw,24px)] leading-snug font-bold text-(--nb-rose-deep) italic">{copy(section, 'title', values, d.plaque)}</p>
        </div>
        <p className="nb-reveal mt-10 text-[19px] font-semibold text-(--nb-ink) italic">With love,</p>
        <p className="nb-reveal nb-script nb-foil text-[clamp(42px,11cqw,60px)] leading-tight">{d.pair}</p>
        <p className="nb-reveal text-[18px] font-semibold text-(--nb-ink)/80 italic">{copy(section, 'body', values, d.families)}</p>
        {d.hashtag && <p className="nb-reveal nb-caps mt-3 text-[12px] font-semibold text-(--nb-rose)">{d.hashtag}</p>}
        <div className="relative mx-auto mt-8 flex max-w-sm items-end justify-center gap-3" aria-hidden="true">
          <svg viewBox="0 0 60 70" className="w-12" overflow="visible"><Candle x={4} y={70} h={40} w={18} /><Candle x={30} y={70} h={26} w={16} /></svg>
          <QuranAndTasbih className="w-56" />
        </div>
        <p className="nb-caps mt-8 text-[10px] font-semibold text-(--nb-gold-dark)">Crafted with love by InviteAura</p>
      </div>
    </footer>
  );
}
