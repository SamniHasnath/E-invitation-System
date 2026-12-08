import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AddPhotoButton } from '../SiteEdit';
import { googleCalendarUrl } from '../shared/eventText';
import { useRsvpForm, type RsvpChoice } from '../shared/useRsvpForm';
import { icsFor } from '../theme';
import type { RsvpInput, SiteSection } from '../types';
import { Ganesha, Garland, Kalash, Kolam, Lamp, Lotus, Toran } from './art';
import { copy, greetingName, useTm } from './data';
import { FlipTile, Tilt, petalBurst, useCountdown, useParallax } from './motion';

export interface TmSectionProps { section: SiteSection }

type IconName = 'calendar' | 'clock' | 'pin' | 'map' | 'share' | 'users' | 'table' | 'edit' | 'phone' | 'mail' | 'gift' | 'shirt';
export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...p}>
      {name === 'calendar' && <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>}
      {name === 'clock' && <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>}
      {name === 'pin' && <><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0113 0c0 4.8-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></>}
      {name === 'map' && <path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2-6-2zM9 4.5v13M15 6.5v13" />}
      {name === 'share' && <><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1" /></>}
      {name === 'users' && <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M16 6.2a3 3 0 010 5.6M17.5 14.7c1.6.6 2.7 2 3 4.3" /></>}
      {name === 'table' && <><ellipse cx="12" cy="9" rx="8.5" ry="3.5" /><path d="M5 10.5V18M19 10.5V18M12 12.5V20" /></>}
      {name === 'edit' && <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />}
      {name === 'phone' && <path d="M6.5 3.5l3 .5 1.3 3.7-2 1.4a11 11 0 005.6 5.6l1.4-2 3.7 1.3.5 3a2 2 0 01-2.2 2A16.5 16.5 0 014.5 5.7a2 2 0 012-2.2z" />}
      {name === 'mail' && <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3.5 7l8.5 6 8.5-6" /></>}
      {name === 'gift' && <><rect x="3.5" y="9" width="17" height="11" rx="1.5" /><path d="M3 9h18M12 9v11M12 9c-1.5-4-5.5-4.5-5.5-2S10 9 12 9zm0 0c1.5-4 5.5-4.5 5.5-2S14 9 12 9z" /></>}
      {name === 'shirt' && <path d="M8 4l-4.5 2.5 2 4L7 10v10h10V10l1.5.5 2-4L16 4c-.7 1.5-2.2 2.5-4 2.5S8.7 5.5 8 4z" />}
    </svg>
  );
}

function Shell({ id, children, alt = false }: { id: string; children: ReactNode; alt?: boolean }) {
  return (
    <section data-tm={id} className={`tm-section ${alt ? 'tm-section-alt' : ''}`}>
      <div className="tm-wrap">{children}</div>
    </section>
  );
}

function Heading({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div className="tm-reveal mb-10 text-center">
      {kicker && <p className="tm-kicker">{kicker}</p>}
      <h2 className="tm-h2">{title}</h2>
      <Kolam className="mx-auto mt-3 w-48" />
    </div>
  );
}

const depth = (d: number): CSSProperties => ({ ['--d' as string]: d });

/** Petals drifting down over the hero. */
function Petals({ n }: { n: number }) {
  return (
    <div className="tm-petals" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={`tm-petal ${i % 3 === 0 ? 'tm-petal-jasmine' : ''}`} style={{ left: `${(i * 37 + 7) % 100}%`, animationDelay: `${-(i * 1.3) % 11}s`, animationDuration: `${9 + (i % 5) * 1.6}s` }} />
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ hero

export function Hero({ section, opened }: TmSectionProps & { opened: boolean }) {
  const { d, values, calm } = useTm();
  const ref = useParallax<HTMLElement>(!calm);
  const showDate = section.config?.showDate !== false;
  return (
    <section ref={ref} data-tm="hero" className={`tm-hero ${opened ? 'go' : ''}`} aria-label="Invitation">
      <div className="tm-hero-bg" aria-hidden="true" />
      <Toran className="tm-layer" />
      <div className="tm-layer tm-garlands" style={depth(10)} aria-hidden="true">
        <Garland beads={8} className="tm-garland-l1" />
        <Garland beads={5} className="tm-garland-l2" />
        <Garland beads={8} className="tm-garland-r1" />
        <Garland beads={5} className="tm-garland-r2" />
      </div>
      <div className="tm-hero-inner">
        <p className="tm-rise tm-pillaiyar" style={{ animationDelay: '.2s' }} aria-hidden="true">உ</p>
        <div className="tm-rise tm-layer-in" style={{ ...depth(18), animationDelay: '.3s' }}><Ganesha className="tm-ganesha" /></div>
        {d.tamilTitle && <p lang="ta" className="tm-rise tm-tamil" style={{ animationDelay: '.45s' }}>{d.tamilTitle}</p>}
        <p className="tm-rise tm-kicker" style={{ animationDelay: '.55s' }}>{d.blessing}</p>

        <div className="tm-rise tm-arch-stage" style={{ animationDelay: '.7s' }}>
          <Tilt max={8} className="tm-arch-tilt">
            <div className="tm-arch">
              <Kalash className="tm-kalash" />
              <div className="tm-arch-photo">
                {d.photo ? <img src={d.photo} alt={d.pair} /> : (
                  <div className="tm-arch-empty">
                    <span className="tm-monogram">{d.initials.split('').join(' & ')}</span>
                    <AddPhotoButton field="coverImage" label="Add couple photo" className="mt-3" />
                  </div>
                )}
              </div>
              <span className="tm-pillar tm-pillar-l" aria-hidden="true" />
              <span className="tm-pillar tm-pillar-r" aria-hidden="true" />
            </div>
          </Tilt>
          <div className="tm-lamp-l tm-layer-in" style={depth(26)}><Lamp className="h-full w-full" /></div>
          <div className="tm-lamp-r tm-layer-in" style={depth(26)}><Lamp className="h-full w-full" /></div>
        </div>

        <h1 className="tm-rise tm-names" style={{ animationDelay: '.95s' }}>
          {copy(section, 'title', values, d.pair).split(' & ').map((n, i, a) => (
            <span key={i}>{n}{i < a.length - 1 && <span className="tm-amp"> &amp; </span>}</span>
          ))}
        </h1>
        {showDate && d.start && (
          <div className="tm-rise tm-hero-date" style={{ animationDelay: '1.15s' }}>
            <span>{d.weekday}</span><span className="tm-dot" aria-hidden="true" /><span>{d.dateLong}</span>
            {d.muhurtham && <><span className="tm-dot" aria-hidden="true" /><span>{d.muhurtham}</span></>}
          </div>
        )}
        {d.venue && <p className="tm-rise tm-hero-venue" style={{ animationDelay: '1.3s' }}>{d.venue}</p>}
        <span className="tm-rise tm-scroll" style={{ animationDelay: '1.6s' }} aria-hidden="true">Scroll</span>
      </div>
      <Petals n={calm ? 0 : 16} />
    </section>
  );
}

// ------------------------------------------------------------------ blessing / invitation

export function IntroSection({ section }: TmSectionProps) {
  const { d, values } = useTm();
  return (
    <Shell id="intro">
      <div className="tm-reveal mx-auto max-w-2xl">
        <Tilt max={5}>
          <article className="tm-card tm-invite">
            <Lotus className="mx-auto w-14" />
            <p className="tm-kicker mt-3">{copy(section, 'title', values, d.blessing)}</p>
            <p className="tm-body mt-4">{d.message}</p>
            <div className="tm-families">
              <div>
                <p className="tm-script-name">{d.bride}</p>
                {d.brideParents && <p className="tm-small">Daughter of {d.brideParents}</p>}
              </div>
              <span className="tm-weds" aria-hidden="true">weds</span>
              <div>
                <p className="tm-script-name">{d.groom}</p>
                {d.groomParents && <p className="tm-small">Son of {d.groomParents}</p>}
              </div>
            </div>
            {d.start && <p className="tm-body mt-2"><strong>{d.weekday}, {d.dateLong}</strong>{d.muhurtham ? ` · Muhurtham ${d.muhurtham}` : ''}</p>}
            {d.venue && <p className="tm-body">{d.venue}{d.address ? `, ${d.address}` : ''}</p>}
            <Kolam className="mx-auto mt-5 w-40" />
            <p className="tm-presence">{d.presence}</p>
          </article>
        </Tilt>
      </div>
      <div className="tm-couple-profiles-wrap">
        <div className="tm-reveal tm-couple-profile-heading">
          <p className="tm-kicker">Two lives, one celebration</p>
          <h3 className="tm-h2">Meet the couple</h3>
          <Kolam className="mx-auto mt-3 w-36" />
        </div>
        <div className="tm-couple-profiles">
          <CoupleProfile role="Bride" name={d.bride} profession={d.brideProfession} family={d.brideParents} photo={d.bridePortrait} photoField="bridePortrait" />
          <div className="tm-profile-join" aria-hidden="true"><Lotus className="w-12" /><span>together</span></div>
          <CoupleProfile role="Groom" name={d.groom} profession={d.groomProfession} family={d.groomParents} photo={d.groomPortrait} photoField="groomPortrait" />
        </div>
      </div>
    </Shell>
  );
}

function CoupleProfile({ role, name, profession, family, photo, photoField }: { role: string; name: string; profession: string; family: string; photo: string; photoField: string }) {
  return (
    <Tilt max={7} className="tm-reveal tm-profile-tilt">
      <article className="tm-card tm-profile-card">
        <div className="tm-profile-photo">
          {photo ? <img src={photo} alt={`${name}, ${role.toLowerCase()}`} /> : <div className="tm-profile-placeholder" aria-label={`${role} portrait not added`}><span>{name.charAt(0).toUpperCase()}</span><AddPhotoButton field={photoField} label={`Add ${role.toLowerCase()} photo`} /></div>}
          <span className="tm-profile-role">{role}</span>
        </div>
        <div className="tm-profile-copy">
          <h4 className="tm-script-name">{name}</h4>
          {profession && <p className="tm-profile-profession">{profession}</p>}
          {family && <p className="tm-small">{family}</p>}
          {photo && <AddPhotoButton field={photoField} label={`Change ${role.toLowerCase()} photo`} className="tm-profile-edit" />}
        </div>
      </article>
    </Tilt>
  );
}

// ------------------------------------------------------------------ events

export function EventsSection({ section }: TmSectionProps) {
  const { d, values } = useTm();
  const cards: { n: string; title: string; lines: { icon: IconName; text: string }[]; map: string }[] = [];
  if (d.start || d.venue) {
    cards.push({
      n: '01', title: 'Wedding Ceremony', map: d.mapUrl,
      lines: [
        ...(d.start ? [{ icon: 'calendar' as const, text: `${d.weekday}, ${d.dateLong}` }] : []),
        ...(d.muhurtham ? [{ icon: 'clock' as const, text: `Muhurtham ${d.muhurtham}` }] : []),
        ...(d.venue || d.address ? [{ icon: 'pin' as const, text: [d.venue, d.address].filter(Boolean).join(', ') }] : []),
        ...(d.dressCode ? [{ icon: 'shirt' as const, text: d.dressCode }] : []),
      ],
    });
  }
  if (d.reception) {
    cards.push({
      n: '02', title: d.reception.title, map: d.reception.mapUrl,
      lines: [
        { icon: 'clock', text: d.reception.when },
        { icon: 'pin', text: [d.reception.venue, d.reception.address].filter(Boolean).join(', ') },
      ],
    });
  }
  if (!cards.length) return null;
  return (
    <Shell id="events" alt>
      <Heading kicker={copy(section, 'subtitle', values, 'Subha Muhurtham')} title={copy(section, 'title', values, 'Wedding events')} />
      <div className={`tm-events ${cards.length === 1 ? 'tm-events-one' : ''}`}>
        {cards.map((c, i) => (
          <Tilt key={c.n} max={12} className="tm-reveal" style={{ transitionDelay: `${i * 120}ms` }}>
            <div className="tm-card tm-event">
              <span className="tm-event-arch" aria-hidden="true" />
              <p className="tm-event-n">Event {c.n}</p>
              <h3 className="tm-event-title">{c.title}</h3>
              <ul className="tm-event-lines">
                {c.lines.map((l, j) => <li key={j}><Icon name={l.icon} className="h-[18px] w-[18px] shrink-0" /><span>{l.text}</span></li>)}
              </ul>
              {c.map && <a className="tm-btn-ghost mt-5" href={c.map} target="_blank" rel="noreferrer"><Icon name="map" className="h-4 w-4" /> Open in Maps</a>}
            </div>
          </Tilt>
        ))}
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ countdown + calendar + share

export function CountdownSection({ section }: TmSectionProps) {
  const { d, values, payload } = useTm();
  const { parts, done } = useCountdown(d.start);
  const [shared, setShared] = useState('');
  if (!d.start) return null;
  const title = `${d.pair} — Wedding`;
  const where = [d.venue, d.address].filter(Boolean).join(', ');

  const share = async () => {
    // Share the public invitation, never this guest's personal link.
    const url = new URL(typeof location !== 'undefined' ? location.href : 'https://example.com');
    url.searchParams.delete('g');
    const link = payload.mode === 'live' ? url.toString() : url.origin + (payload.slug ? `/invite/${payload.slug}` : '');
    const text = `${d.pair} invite you to their wedding on ${d.dateLong}.`;
    try {
      if (navigator.share) { await navigator.share({ title, text, url: link }); return; }
      await navigator.clipboard.writeText(`${text} ${link}`);
      setShared('Invitation link copied');
    } catch { /* cancelled */ }
  };

  return (
    <Shell id="countdown">
      <Heading kicker={`${d.weekday}, ${d.dateLong}`} title={copy(section, 'title', values, 'Time until we say I do')} />
      {done ? <p className="tm-reveal tm-h2 text-center">The auspicious day is here!</p> : (
        <div className="tm-reveal tm-flips" role="timer" aria-label="Time until the wedding">
          {parts.map(([label, value]) => <FlipTile key={label} value={value} label={label} />)}
        </div>
      )}
      <div className="tm-reveal mt-10 flex flex-wrap justify-center gap-3">
        <a className="tm-btn" href={googleCalendarUrl(title, d.start, d.end, where, d.presence)} target="_blank" rel="noreferrer"><Icon name="calendar" className="h-4 w-4" /> Add to Calendar</a>
        <a className="tm-btn-ghost" href={icsFor(title, d.start.toISOString(), d.end?.toISOString(), where)} download="wedding.ics"><Icon name="calendar" className="h-4 w-4" /> Apple / Outlook</a>
        <button type="button" className="tm-btn-ghost" onClick={share}><Icon name="share" className="h-4 w-4" /> Share Invitation</button>
      </div>
      <p className="tm-small mt-3 text-center" role="status">{shared}</p>
    </Shell>
  );
}

// ------------------------------------------------------------------ gallery (arch frames)

export function GallerySection({ section }: TmSectionProps) {
  const { d, values } = useTm();
  const [active, setActive] = useState<number | null>(null);
  const photos = d.gallery;
  const n = Math.max(photos.length, 3);
  return (
    <Shell id="gallery" alt>
      <Heading kicker="Memories" title={copy(section, 'title', values, 'Moments')} />
      <div className="tm-gallery" onClick={() => setActive(null)}>
        {Array.from({ length: n }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`tm-reveal tm-frame ${active === i ? 'is-active' : ''}`}
            style={{ transitionDelay: `${(i % 3) * 100}ms` }}
            onClick={(e) => { e.stopPropagation(); if (photos[i]) setActive(active === i ? null : i); }}
            aria-label={photos[i] ? `Photo ${i + 1}` : `Photo frame ${i + 1}`}
          >
            {photos[i] ? <img src={photos[i]} alt="" loading="lazy" /> : (
              <span className="tm-frame-empty">
                <Lotus className="w-12 opacity-70" />
                {i === 0 && <AddPhotoButton field="gallery" label="Add photos" className="mt-3" />}
              </span>
            )}
          </button>
        ))}
      </div>
      {!photos.length && <p className="tm-reveal tm-small mt-6 text-center">Photos from the wedding will be shared here.</p>}
    </Shell>
  );
}

// ------------------------------------------------------------------ gifts

export function GiftsSection({ section }: TmSectionProps) {
  const { d, values } = useTm();
  if (!d.gifts) return null;
  return (
    <Shell id="gifts">
      <Heading title={copy(section, 'title', values, 'Blessings & gifts')} />
      <Tilt max={8} className="tm-reveal mx-auto max-w-xl">
        <div className="tm-card p-8 text-center">
          <span className="tm-icon-badge"><Icon name="gift" className="h-7 w-7" /></span>
          <p className="tm-body mt-4">{d.gifts}</p>
        </div>
      </Tilt>
    </Shell>
  );
}

// ------------------------------------------------------------------ RSVP (one guest)

const CHOICES: [RsvpChoice, string, string][] = [
  ['ACCEPTED', 'Joyfully accept', 'We’ll be there'],
  ['MAYBE', 'Not sure yet', 'We’ll try our best'],
  ['DECLINED', 'Regretfully decline', 'Sending blessings'],
];

export function RsvpSection({ section, onRsvp }: TmSectionProps & { onRsvp?: (input: RsvpInput) => Promise<void> }) {
  const { values, payload, calm } = useTm();
  const r = useRsvpForm(payload, onRsvp);
  const box = useRef<HTMLDivElement>(null);
  const seen = useRef(0);
  useEffect(() => {
    if (!r.celebrate || r.celebrate === seen.current || calm) return;
    seen.current = r.celebrate;
    const b = box.current?.getBoundingClientRect();
    if (b) petalBurst(b.left + b.width / 2, b.top + 60, 60);
  }, [r.celebrate, calm]);

  const guestName = payload.guest?.name ?? (r.isPreview ? greetingName(payload) : '');
  const table = payload.guest?.tableNumber ?? (r.isPreview ? '4' : null);
  const deadline = payload.rsvp.deadline ? new Date(payload.rsvp.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const personalOnly = !payload.guest && !r.isPreview && !payload.rsvp.allowOpenRsvp;
  const label = (s: string) => CHOICES.find(([k]) => k === s)?.[1] ?? s;

  return (
    <Shell id="rsvp" alt>
      <Heading kicker={copy(section, 'subtitle', values, deadline ? `Kindly reply by ${deadline}` : 'Kindly let us know')} title={copy(section, 'title', values, 'Will you bless us with your presence?')} />
      <div ref={box} className="tm-reveal mx-auto max-w-xl">
        <div className="tm-card tm-rsvp">
          {guestName && <p className="tm-rsvp-dear">Dear {guestName},</p>}
          {(payload.guest || r.isPreview) && (
            <div className="tm-chips">
              <span className="tm-chip"><Icon name="users" className="h-4 w-4" /> {r.maxParty} {r.maxParty === 1 ? 'seat' : 'seats'} reserved for you</span>
              {table && <span className="tm-chip tm-chip-strong"><Icon name="table" className="h-4 w-4" /> Table {table}</span>}
            </div>
          )}
          {r.isPreview && <p className="tm-small mt-2">Preview: each guest sees their own name, seats and table here. Replies aren’t saved.</p>}

          {payload.guestLinkInvalid ? (
            <p className="tm-body mt-4">This personal link is no longer valid. Please ask the family for a new one.</p>
          ) : !payload.rsvp.open ? (
            <p className="tm-body mt-4">{payload.rsvp.reason || 'RSVPs are closed.'}</p>
          ) : personalOnly ? (
            <p className="tm-body mt-4">RSVPs are personal for this wedding. Please open the invitation link the family sent you to reply.</p>
          ) : !r.editing && r.status ? (
            <div className="mt-4 text-center">
              <p className="tm-kicker">Your answer</p>
              <p className="tm-rsvp-answer">{label(r.status)}</p>
              {r.status === 'ACCEPTED' && payload.rsvp.collectAttendingCount && <p className="tm-small">{r.count} {r.count === 1 ? 'person' : 'people'} attending</p>}
              {r.done && <p className="tm-small mt-2" role="status">{r.done}</p>}
              {(payload.rsvp.allowUpdates || r.isPreview) ? (
                <button type="button" className="tm-btn-ghost mt-4" onClick={r.startEditing}><Icon name="edit" className="h-4 w-4" /> Change my answer</button>
              ) : <p className="tm-small mt-3">To change your answer, please contact the family.</p>}
            </div>
          ) : (
            <form className="mt-4 space-y-5" onSubmit={(e) => r.submit(e, { declined: 'Thank you for letting us know. Your blessings mean the world.', saved: 'Thank you! We look forward to celebrating with you.' })} noValidate>
              <div className="tm-choices" role="radiogroup" aria-label="Will you attend?">
                {CHOICES.map(([value, title, note]) => (
                  <button key={value} type="button" role="radio" aria-checked={r.status === value} className="tm-choice" onClick={() => r.setStatus(value)}>
                    <span className="tm-choice-title">{title}</span>
                    <span className="tm-choice-note">{note}</span>
                  </button>
                ))}
              </div>
              {r.errors.status && <p className="tm-error">{r.errors.status}</p>}

              {r.needsIdentity && !r.isPreview && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="tm-field"><span>Your name</span><input className="tm-input" value={r.form.name} onChange={(e) => r.setField('name', e.target.value)} autoComplete="name" />{r.errors.name && <em className="tm-error">{r.errors.name}</em>}</label>
                  <label className="tm-field"><span>Email</span><input className="tm-input" type="email" value={r.form.email} onChange={(e) => r.setField('email', e.target.value)} autoComplete="email" />{r.errors.email && <em className="tm-error">{r.errors.email}</em>}</label>
                </div>
              )}

              {r.status === 'ACCEPTED' && payload.rsvp.collectAttendingCount && (
                <div className="tm-field">
                  <span>How many of you will attend?</span>
                  <div className="tm-stepper">
                    <button type="button" aria-label="One fewer" onClick={() => r.setCount(Math.max(1, r.count - 1))} disabled={r.count <= 1}>−</button>
                    <output aria-live="polite">{Math.min(r.count, r.maxParty)}</output>
                    <button type="button" aria-label="One more" onClick={() => r.setCount(Math.min(r.maxParty, r.count + 1))} disabled={r.count >= r.maxParty}>+</button>
                  </div>
                  <small className="tm-small">Up to {r.maxParty} {r.maxParty === 1 ? 'person' : 'people'} on this invitation.</small>
                  {r.errors.attendingCount && <em className="tm-error">{r.errors.attendingCount}</em>}
                </div>
              )}
              {payload.rsvp.collectDietary && r.status !== 'DECLINED' && (
                <label className="tm-field"><span>Food preferences</span><input className="tm-input" value={r.form.dietary} onChange={(e) => r.setField('dietary', e.target.value)} maxLength={300} placeholder="e.g. pure vegetarian" /></label>
              )}
              {payload.rsvp.collectMessage && (
                <label className="tm-field"><span>Blessings for the couple (optional)</span><textarea className="tm-input min-h-24" value={r.form.message} onChange={(e) => r.setField('message', e.target.value)} maxLength={500} /></label>
              )}
              {r.errors.form && <p className="tm-error" role="alert">{r.errors.form}</p>}
              <button type="submit" className="tm-btn w-full justify-center" disabled={r.busy}>{r.busy ? 'Sending…' : 'Send my reply'}</button>
            </form>
          )}
        </div>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ footer

export function FooterSection({ section }: TmSectionProps) {
  const { d, values } = useTm();
  return (
    <footer data-tm="footer" className="tm-footer">
      <div className="tm-footer-lamps" aria-hidden="true"><Lamp className="h-28 w-14" /><Ganesha className="h-24 w-20" /><Lamp className="h-28 w-14" /></div>
      <p className="tm-kicker mt-4">{copy(section, 'body', values, 'With love & blessings')}</p>
      <p className="tm-names tm-footer-names">{d.pair}</p>
      <p className="tm-small mt-2">We look forward to celebrating this joyous occasion with you.</p>
      <p className="tm-hearts" aria-hidden="true">♥ ♥ ♥</p>
      {(d.contactName || d.contactPhone || d.contactEmail) && (
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          {d.contactName && <span className="tm-small">Contact {d.contactName}</span>}
          {d.contactPhone && <a className="tm-chip" href={`tel:${d.contactPhone.replace(/\s/g, '')}`}><Icon name="phone" className="h-4 w-4" /> {d.contactPhone}</a>}
          {d.contactEmail && <a className="tm-chip" href={`mailto:${d.contactEmail}`}><Icon name="mail" className="h-4 w-4" /> {d.contactEmail}</a>}
        </div>
      )}
    </footer>
  );
}
