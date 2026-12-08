import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { AddPhotoButton } from '../SiteEdit';
import { googleCalendarUrl } from '../shared/eventText';
import { useRsvpForm, type RsvpChoice } from '../shared/useRsvpForm';
import { icsFor } from '../theme';
import type { RsvpInput, SiteSection } from '../types';
import { copy, greetingName, useBb } from './data';
import { FlipTile, Tilt, confettiBurst, useCountdown } from './motion';

const CakeScene = lazy(() => import('./CakeScene').then((m) => ({ default: m.CakeScene })));

export interface BbSectionProps { section: SiteSection }

// ------------------------------------------------------------------ small parts

type IconName = 'calendar' | 'clock' | 'pin' | 'shirt' | 'gift' | 'phone' | 'mail' | 'play' | 'pause' | 'heart' | 'map' | 'users' | 'table' | 'edit';
export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...p}>
      {name === 'calendar' && <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>}
      {name === 'clock' && <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>}
      {name === 'pin' && <><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0113 0c0 4.8-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></>}
      {name === 'shirt' && <path d="M8 4l-4.5 2.5 2 4L7 10v10h10V10l1.5.5 2-4L16 4c-.7 1.5-2.2 2.5-4 2.5S8.7 5.5 8 4z" />}
      {name === 'gift' && <><rect x="3.5" y="9" width="17" height="11" rx="1.5" /><path d="M3 9h18M12 9v11M12 9c-1.5-4-5.5-4.5-5.5-2S10 9 12 9zm0 0c1.5-4 5.5-4.5 5.5-2S14 9 12 9z" /></>}
      {name === 'phone' && <path d="M6.5 3.5l3 .5 1.3 3.7-2 1.4a11 11 0 005.6 5.6l1.4-2 3.7 1.3.5 3a2 2 0 01-2.2 2A16.5 16.5 0 014.5 5.7a2 2 0 012-2.2z" />}
      {name === 'mail' && <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3.5 7l8.5 6 8.5-6" /></>}
      {name === 'play' && <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />}
      {name === 'pause' && <path d="M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z" fill="currentColor" stroke="none" />}
      {name === 'heart' && <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.6 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" />}
      {name === 'map' && <path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2-6-2zM9 4.5v13M15 6.5v13" />}
      {name === 'users' && <><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M16 6.2a3 3 0 010 5.6M17.5 14.7c1.6.6 2.7 2 3 4.3" /></>}
      {name === 'table' && <><ellipse cx="12" cy="9" rx="8.5" ry="3.5" /><path d="M5 10.5V18M19 10.5V18M12 12.5V20" /></>}
      {name === 'edit' && <path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />}
    </svg>
  );
}

function Shell({ id, children, tone = 'base', className = '' }: { id: string; children: ReactNode; tone?: 'base' | 'alt'; className?: string }) {
  return (
    <section data-bb={id} className={`bb-section ${tone === 'alt' ? 'bb-section-alt' : ''} ${className}`}>
      <div className="bb-wrap">{children}</div>
    </section>
  );
}

function Heading({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <div className="bb-reveal mb-10 text-center">
      {kicker && <p className="bb-kicker">{kicker}</p>}
      <h2 className="bb-h2">{title}</h2>
      <span className="bb-squiggle" aria-hidden="true" />
    </div>
  );
}

const sparkleColors = (primary: string, accent: string, mood: string) =>
  mood === 'golden' ? [accent, '#e9d8a6', '#2f5d4a', '#ffffff'] : mood === 'neon' ? [primary, accent, '#b5ff3d', '#ffe03d'] : [primary, accent, '#ffd37a', '#8fd3ff', '#9be3c0'];

// ------------------------------------------------------------------ extruded 3D age number

export function AgeNumber({ value, className = '', decorative = false }: { value: string; className?: string; decorative?: boolean }) {
  const LAYERS = 14;
  return (
    <div className={`bb-age ${className}`} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Turning ${value}` })}>
      <div className="bb-age-spin">
        {Array.from({ length: LAYERS }, (_, i) => (
          <span key={i} className="bb-age-layer" style={{ transform: `translateZ(${-i * 1.6}px)`, opacity: 1 - i / (LAYERS * 1.6) }} aria-hidden="true">{value}</span>
        ))}
        <span className="bb-age-face" aria-hidden="true">{value}</span>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ hero

export function Hero({ section, opened }: BbSectionProps & { opened: boolean }) {
  const { d, values, mood, calm, colors } = useBb();
  const [blow, setBlow] = useState(0);
  const [out, setOut] = useState(false);
  const [hint, setHint] = useState('');
  const holding = useRef<{ start: number; frame: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const HOLD_MS = 1300;

  const finish = () => {
    setOut(true);
    setBlow(1);
    setHint(`Make a wish, ${d.first}!`);
    const r = btn.current?.getBoundingClientRect();
    if (!calm && r) {
      const c = sparkleColors(colors.primary, colors.accent, mood);
      confettiBurst(r.left + r.width / 2, r.top - 120, c, 120, 1.3);
      setTimeout(() => confettiBurst(r.left + r.width / 2 - 140, r.top - 200, c, 50), 250);
      setTimeout(() => confettiBurst(r.left + r.width / 2 + 140, r.top - 200, c, 50), 450);
    }
  };
  const startHold = () => {
    if (out || holding.current) return;
    setHint('Keep blowing…');
    const h = { start: performance.now(), frame: 0 };
    holding.current = h;
    const step = () => {
      const k = Math.min((performance.now() - h.start) / HOLD_MS, 1);
      setBlow(k);
      if (k >= 1) { holding.current = null; finish(); return; }
      h.frame = requestAnimationFrame(step);
    };
    h.frame = requestAnimationFrame(step);
  };
  const endHold = () => {
    const h = holding.current;
    if (!h) return;
    cancelAnimationFrame(h.frame);
    holding.current = null;
    if (!out) { setBlow(0); setHint('Hold the button a little longer to blow them all out.'); }
  };
  useEffect(() => () => { if (holding.current) cancelAnimationFrame(holding.current.frame); }, []);
  const relight = () => { setOut(false); setBlow(0); setHint(''); };

  const candles = d.age || 1;
  return (
    <section data-bb="hero" className={`bb-hero ${opened ? 'go' : ''}`} aria-label="Invitation">
      <div className="bb-hero-bg" aria-hidden="true" />
      <div className="bb-hero-grid">
        <div className="bb-hero-text">
          <p className="bb-rise bb-kicker" style={{ animationDelay: '.15s' }}>{d.theme ? `${d.theme} · ` : ''}You’re invited to celebrate</p>
          <h1 className="bb-rise bb-name" style={{ animationDelay: '.3s' }}>{copy(section, 'title', values, d.name)}</h1>
          <p className="bb-rise bb-turning" style={{ animationDelay: '.45s' }}>{d.age ? 'is turning' : copy(section, 'subtitle', values, 'is celebrating')}</p>
          {d.age > 0 && <AgeNumber value={String(d.age)} className="bb-rise" />}
          {d.message && <p className="bb-rise bb-lead" style={{ animationDelay: '.75s' }}>{d.message}</p>}
          {section.config?.showDate !== false && d.start && (
            <p className="bb-rise bb-datepill" style={{ animationDelay: '.9s' }}>
              <Icon name="calendar" className="h-4 w-4" /> {d.weekday}, {d.dateLong}{d.time ? ` · ${d.time}` : ''}
            </p>
          )}
        </div>
        <div className="bb-hero-cake">
          <div className="bb-cake-stage">
            <Suspense fallback={<div className="bb-cake3d" />}>
              <CakeScene candles={candles} mood={mood} primary={colors.primary} accent={colors.accent} blow={blow} out={out} calm={calm} className="h-full w-full" />
            </Suspense>
          </div>
          <div className="bb-blow">
            {!out ? (
              <button
                ref={btn}
                type="button"
                className="bb-btn bb-blow-btn"
                style={{ ['--k' as string]: blow }}
                onPointerDown={(e) => { e.preventDefault(); startHold(); }}
                onPointerUp={endHold}
                onPointerLeave={endHold}
                onPointerCancel={endHold}
                onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); startHold(); } }}
                onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') endHold(); }}
                onContextMenu={(e) => e.preventDefault()}
              >
                <span className="bb-blow-fill" aria-hidden="true" />
                <span className="relative">Hold to blow out {candles === 1 ? 'the candle' : `all ${candles} candles`}</span>
              </button>
            ) : (
              <button type="button" className="bb-btn-ghost" onClick={relight}>Light the candles again</button>
            )}
            <p className="bb-blow-hint" aria-live="polite">{hint}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ hosts' letter

export function LetterSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  const text = d.letter || copy(section, 'body', values);
  if (!text) return null;
  return (
    <Shell id="letter">
      <div className="bb-reveal bb-letter-stage">
        <Tilt max={6} className="mx-auto max-w-2xl">
          <article className="bb-letter">
            <span className="bb-letter-tape" aria-hidden="true" />
            <h2 className="bb-letter-title">{copy(section, 'title', values, 'A little note')}</h2>
            <p className="bb-letter-greet">Dear friends &amp; family,</p>
            <p className="bb-letter-body">{text}</p>
            <p className="bb-letter-sign">With love,<br /><span>{d.hosts || d.name}</span></p>
          </article>
        </Tilt>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ countdown

export function CountdownSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  const { parts, done } = useCountdown(d.start);
  if (!d.start) return null;
  return (
    <Shell id="countdown" tone="alt">
      <Heading kicker={d.dateLong} title={copy(section, 'title', values, 'The party starts in')} />
      {done ? (
        <p className="bb-reveal bb-h2 text-center">It’s party time!</p>
      ) : (
        <div className="bb-reveal bb-flips" role="timer" aria-label="Time until the party">
          {parts.map(([label, value]) => <FlipTile key={label} value={value} label={label} />)}
        </div>
      )}
    </Shell>
  );
}

// ------------------------------------------------------------------ details + 3D map pin

export function DetailsSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  const title = `${d.name}’s ${d.ageWord ? `${d.ageWord} ` : ''}birthday`;
  const where = [d.venue, d.address].filter(Boolean).join(', ');
  const tiles: { icon: IconName; label: string; main: string; sub?: string }[] = [];
  if (d.start) tiles.push({ icon: 'calendar', label: 'Date', main: d.weekday, sub: d.dateLong });
  if (d.time) tiles.push({ icon: 'clock', label: 'Time', main: d.time, sub: d.endTime ? `until ${d.endTime}` : undefined });
  if (d.venue || d.address) tiles.push({ icon: 'pin', label: 'Venue', main: d.venue || d.address, sub: d.venue ? d.address : undefined });
  if (d.dressCode) tiles.push({ icon: 'shirt', label: 'Dress code', main: d.dressCode, sub: d.dressNote || undefined });
  if (!tiles.length) return null;
  return (
    <Shell id="details">
      <Heading kicker="Save the date" title={copy(section, 'title', values, 'Party details')} />
      <div className="bb-details">
        <div className="bb-tiles">
          {tiles.map((t, i) => (
            <Tilt key={t.label} max={14} className="bb-reveal" style={{ transitionDelay: `${i * 90}ms` }}>
              <div className="bb-card bb-tile">
                <span className="bb-tile-icon"><Icon name={t.icon} /></span>
                <p className="bb-tile-label">{t.label}</p>
                <p className="bb-tile-main">{t.main}</p>
                {t.sub && <p className="bb-tile-sub">{t.sub}</p>}
              </div>
            </Tilt>
          ))}
        </div>
        {(d.venue || d.address) && (
          <div className="bb-reveal bb-mapcard">
            <div className="bb-map3d" aria-hidden="true">
              <div className="bb-map-plane">
                <span className="bb-road bb-road-a" /><span className="bb-road bb-road-b" /><span className="bb-road bb-road-c" />
                <span className="bb-park" /><span className="bb-pin-shadow" />
              </div>
              <div className="bb-pin"><span className="bb-pin-head"><Icon name="heart" className="h-5 w-5" /></span></div>
            </div>
            <p className="bb-tile-main mt-2 text-center">{d.venue}</p>
            {d.address && <p className="bb-tile-sub text-center">{d.address}</p>}
          </div>
        )}
      </div>
      <div className="bb-reveal mt-8 flex flex-wrap justify-center gap-3">
        {d.start && (
          <>
            <a className="bb-btn" href={googleCalendarUrl(title, d.start, d.end, where, d.message)} target="_blank" rel="noreferrer"><Icon name="calendar" className="h-4 w-4" /> Add to calendar</a>
            <a className="bb-btn-ghost" href={icsFor(title, d.start.toISOString(), d.end?.toISOString(), where)} download="birthday.ics"><Icon name="calendar" className="h-4 w-4" /> Apple / Outlook</a>
          </>
        )}
        {d.mapUrl && <a className="bb-btn-ghost" href={d.mapUrl} target="_blank" rel="noreferrer"><Icon name="map" className="h-4 w-4" /> Open in Maps</a>}
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ party plan

export function ScheduleSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  if (!d.schedule.length) return null;
  return (
    <Shell id="schedule" tone="alt">
      <Heading kicker="Party plan" title={copy(section, 'title', values, 'How the night goes')} />
      <ol className="bb-plan">
        {d.schedule.map((s, i) => (
          <li key={i} className="bb-reveal bb-plan-item" style={{ transitionDelay: `${i * 80}ms` }}>
            <span className="bb-plan-dot" aria-hidden="true" />
            <Tilt max={10}>
              <div className="bb-card bb-plan-card">
                {s.time && <p className="bb-plan-time">{s.time}</p>}
                <h3 className="bb-plan-title">{s.title}</h3>
                {s.text && <p className="bb-tile-sub">{s.text}</p>}
              </div>
            </Tilt>
          </li>
        ))}
      </ol>
    </Shell>
  );
}

// ------------------------------------------------------------------ 3D polaroid wall

export function GallerySection({ section }: BbSectionProps) {
  const { d, values, calm } = useBb();
  const photos = d.gallery.length ? d.gallery : d.cover ? [d.cover] : [];
  const n = Math.max(photos.length, 4);
  const [active, setActive] = useState<number | null>(null);
  const caps = ['Best day ever', 'Cake first!', 'Party crew', 'Making memories', 'Smile!', 'Forever young'];
  return (
    <Shell id="gallery">
      <Heading kicker="Memories" title={copy(section, 'title', values, 'Photo wall')} />
      <div className="bb-polaroids" onClick={() => setActive(null)}>
        {Array.from({ length: n }, (_, i) => {
          const tilt = ((i * 37) % 13) - 6;
          const isOn = active === i;
          return (
            <button
              key={i}
              type="button"
              className={`bb-reveal bb-polaroid ${isOn ? 'is-active' : ''}`}
              style={{ ['--r' as string]: `${tilt}deg`, transitionDelay: calm ? undefined : `${(i % 4) * 90}ms` }}
              onClick={(e) => { e.stopPropagation(); setActive(isOn ? null : i); }}
              aria-pressed={isOn}
              aria-label={photos[i] ? `Photo ${i + 1}` : `Photo frame ${i + 1}`}
            >
              <span className="bb-polaroid-pin" aria-hidden="true" />
              <span className="bb-polaroid-photo">
                {photos[i] ? <img src={photos[i]} alt="" loading="lazy" draggable={false} /> : (
                  <span className="bb-polaroid-empty">
                    {i === 0 ? <AddPhotoButton field="gallery" label="Add photos" /> : <Icon name="heart" className="h-8 w-8 opacity-60" />}
                  </span>
                )}
              </span>
              <span className="bb-polaroid-cap">{caps[i % caps.length]}</span>
            </button>
          );
        })}
      </div>
      {!photos.length && <p className="bb-reveal bb-tile-sub mt-6 text-center">Photos from the party will be pinned here.</p>}
    </Shell>
  );
}

// ------------------------------------------------------------------ record player

/** Happy Birthday, played with Web Audio when the host hasn't added a song. */
const TUNE: [number, number][] = [
  [392, 0.375], [392, 0.125], [440, 0.5], [392, 0.5], [523.25, 0.5], [493.88, 1],
  [392, 0.375], [392, 0.125], [440, 0.5], [392, 0.5], [587.33, 0.5], [523.25, 1],
  [392, 0.375], [392, 0.125], [783.99, 0.5], [659.25, 0.5], [523.25, 0.5], [493.88, 0.5], [440, 1],
  [698.46, 0.375], [698.46, 0.125], [659.25, 0.5], [523.25, 0.5], [587.33, 0.5], [523.25, 1.2],
];

function playTune(onEnd: () => void) {
  const Ctx = typeof window !== 'undefined' ? (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext) : undefined;
  if (!Ctx) { onEnd(); return () => {}; }
  const ctx = new Ctx();
  const beat = 0.62;
  let t = ctx.currentTime + 0.05;
  for (const [f, len] of TUNE) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + len * beat * 0.95);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + len * beat);
    t += len * beat;
  }
  const id = setTimeout(() => { void ctx.close(); onEnd(); }, (t - ctx.currentTime + 0.2) * 1000);
  return () => { clearTimeout(id); void ctx.close(); };
}

export function MusicSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState('');
  const audio = useRef<HTMLAudioElement | null>(null);
  const stopTune = useRef<(() => void) | null>(null);
  useEffect(() => () => { audio.current?.pause(); stopTune.current?.(); }, []);

  const toggle = async () => {
    setErr('');
    if (playing) {
      audio.current?.pause();
      stopTune.current?.();
      stopTune.current = null;
      setPlaying(false);
      return;
    }
    if (d.songUrl) {
      if (!audio.current) {
        audio.current = new Audio(d.songUrl);
        audio.current.addEventListener('ended', () => setPlaying(false));
      }
      try {
        await audio.current.play();
        setPlaying(true);
      } catch {
        setErr('This song can’t be played here. Playing the birthday tune instead.');
        stopTune.current = playTune(() => setPlaying(false));
        setPlaying(true);
      }
      return;
    }
    stopTune.current = playTune(() => setPlaying(false));
    setPlaying(true);
  };

  return (
    <Shell id="music" tone="alt">
      <Heading kicker="Turn it up" title={copy(section, 'title', values, 'Party anthem')} />
      <div className="bb-reveal bb-player-wrap">
        <Tilt max={8}>
          <div className={`bb-player ${playing ? 'is-playing' : ''}`}>
            <div className="bb-deck" aria-hidden="true">
              <div className="bb-record">
                <span className="bb-record-label"><span>{d.first}</span><small>{d.ageWord || 'Birthday'}</small></span>
              </div>
              <span className="bb-tonearm" />
            </div>
            <div className="bb-player-info">
              <p className="bb-tile-label">Now playing</p>
              <p className="bb-tile-main">{d.songTitle}</p>
              {d.songArtist && <p className="bb-tile-sub">{d.songArtist}</p>}
              <button type="button" className="bb-btn mt-4" onClick={toggle} aria-pressed={playing}>
                <Icon name={playing ? 'pause' : 'play'} className="h-4 w-4" /> {playing ? 'Pause' : 'Play the song'}
              </button>
              {err && <p className="bb-tile-sub mt-2" role="status">{err}</p>}
            </div>
            <div className="bb-eq" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <span key={i} style={{ animationDelay: `${-i * 0.17}s` }} />)}</div>
          </div>
        </Tilt>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ wishes wall

export function WishesSection({ section }: BbSectionProps) {
  const { d, values, payload, mood, colors, calm } = useBb();
  const own = payload.guest?.rsvpMessage?.trim();
  const notes = [...(own ? [{ name: payload.guest!.name, text: own, mine: true }] : []), ...d.wishes.map((w) => ({ ...w, mine: false }))];
  return (
    <Shell id="wishes">
      <Heading kicker={`For ${d.first}`} title={copy(section, 'title', values, 'Wishes wall')} />
      {notes.length ? (
        <div className="bb-wishes">
          {notes.map((w, i) => (
            <button
              key={i}
              type="button"
              className={`bb-reveal bb-wish ${w.mine ? 'is-mine' : ''}`}
              style={{ ['--r' as string]: `${((i * 29) % 9) - 4}deg`, ['--hue' as string]: i % 4 }}
              onClick={(e) => { if (!calm) confettiBurst(e.clientX, e.clientY, sparkleColors(colors.primary, colors.accent, mood), 26, 0.6); }}
            >
              <span className="bb-wish-pin" aria-hidden="true" />
              <span className="bb-wish-text">“{w.text}”</span>
              <span className="bb-wish-name">{w.mine ? 'Your wish' : w.name || 'A friend'}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="bb-reveal bb-tile-sub text-center">Be the first: leave a birthday wish with your RSVP below.</p>
      )}
      <div className="mt-6 text-center"><AddPhotoButton field="wishes" label="Add wishes" /></div>
    </Shell>
  );
}

// ------------------------------------------------------------------ gifts

export function GiftsSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  if (!d.gifts) return null;
  return (
    <Shell id="gifts" tone="alt">
      <Heading title={copy(section, 'title', values, 'Gifts')} />
      <Tilt max={10} className="bb-reveal mx-auto max-w-xl">
        <div className="bb-card p-8 text-center">
          <span className="bb-gift-icon"><Icon name="gift" className="h-9 w-9" /></span>
          <p className="bb-body mt-4">{d.gifts}</p>
        </div>
      </Tilt>
    </Shell>
  );
}

// ------------------------------------------------------------------ RSVP (one guest)

const CHOICES: [RsvpChoice, string, string][] = [
  ['ACCEPTED', 'I’ll be there', 'Count me in!'],
  ['MAYBE', 'Not sure yet', 'I’ll try my best'],
  ['DECLINED', 'Can’t make it', 'Sending love'],
];

export function RsvpSection({ section, onRsvp }: BbSectionProps & { onRsvp?: (input: RsvpInput) => Promise<void> }) {
  const { d, values, payload, mood, colors, calm } = useBb();
  const r = useRsvpForm(payload, onRsvp);
  const formRef = useRef<HTMLFormElement>(null);
  const shownCelebrate = useRef(0);
  useEffect(() => {
    if (!r.celebrate || r.celebrate === shownCelebrate.current || calm) return;
    shownCelebrate.current = r.celebrate;
    const box = formRef.current?.getBoundingClientRect() ?? document.querySelector('[data-bb="rsvp"]')?.getBoundingClientRect();
    if (box) confettiBurst(box.left + box.width / 2, box.top + 80, sparkleColors(colors.primary, colors.accent, mood), 110, 1.2);
  }, [r.celebrate, calm, colors, mood]);

  const guestName = payload.guest?.name ?? (r.isPreview ? greetingName(payload) : '');
  const table = payload.guest?.tableNumber ?? (r.isPreview ? '4' : null);
  const deadline = payload.rsvp.deadline ? new Date(payload.rsvp.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const subtitle = copy(section, 'subtitle', values, deadline ? `Kindly reply by ${deadline}` : 'Kindly let us know');
  const sub = deadline ? subtitle.replace(/\b\d{4}-\d{2}-\d{2}(?:T[^\s]+)?/, deadline) : subtitle;
  const personalOnly = !payload.guest && !r.isPreview && !payload.rsvp.allowOpenRsvp;
  const label = (s: string) => CHOICES.find(([k]) => k === s)?.[1] ?? s;

  return (
    <Shell id="rsvp" tone="alt">
      <Heading kicker={sub} title={copy(section, 'title', values, 'Will you be there?')} />
      <div className="bb-reveal mx-auto max-w-xl">
        <div className="bb-card bb-rsvp">
          {guestName && <p className="bb-rsvp-dear">Dear {guestName},</p>}
          {(payload.guest || r.isPreview) && (
            <div className="bb-rsvp-chips">
              <span className="bb-chip"><Icon name="users" className="h-4 w-4" /> {r.maxParty} {r.maxParty === 1 ? 'seat' : 'seats'} reserved for you</span>
              {table && <span className="bb-chip bb-chip-strong"><Icon name="table" className="h-4 w-4" /> Table {table}</span>}
            </div>
          )}
          {r.isPreview && <p className="bb-tile-sub mt-2">Preview: guests see their own name, seats and table here. Replies aren’t saved.</p>}

          {d.rsvpDetails.length > 0 && (
            <div className="bb-rsvp-details" aria-label="Extra RSVP details">
              {d.rsvpDetails.map((item, i) => (
                <article className="bb-rsvp-detail" key={`${item.title}-${i}`}>
                  <span className="bb-rsvp-detail-star" aria-hidden="true">✦</span>
                  <div>{item.title && <p className="bb-rsvp-detail-title">{item.title}</p>}{item.text && <p className="bb-rsvp-detail-text">{item.text}</p>}</div>
                </article>
              ))}
            </div>
          )}

          {(d.contactName || d.contactPhone || d.contactEmail) && (
            <div className="bb-rsvp-contact">
              <p className="bb-rsvp-contact-label">Questions? {d.contactName ? `Ask ${d.contactName}` : 'Contact the host'}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {d.contactPhone && <a className="bb-chip" href={`tel:${d.contactPhone.replace(/\s/g, '')}`}><Icon name="phone" className="h-4 w-4" /> {d.contactPhone}</a>}
                {d.contactEmail && <a className="bb-chip" href={`mailto:${d.contactEmail}`}><Icon name="mail" className="h-4 w-4" /> {d.contactEmail}</a>}
              </div>
            </div>
          )}

          {payload.guestLinkInvalid ? (
            <p className="bb-body mt-4">This personal link is no longer valid. Please ask {d.hosts || 'your host'} for a new one.</p>
          ) : !payload.rsvp.open ? (
            <p className="bb-body mt-4">{payload.rsvp.reason || 'RSVPs are closed.'}</p>
          ) : personalOnly ? (
            <p className="bb-body mt-4">RSVPs are personal for this party. Please open the invitation link {d.hosts || 'your host'} sent you to reply.</p>
          ) : !r.editing && r.status ? (
            <div className="mt-4 text-center">
              <p className="bb-tile-label">Your answer</p>
              <p className="bb-rsvp-answer">{label(r.status)}</p>
              {r.status === 'ACCEPTED' && payload.rsvp.collectAttendingCount && <p className="bb-tile-sub">{r.count} {r.count === 1 ? 'person' : 'people'} coming</p>}
              {r.done && <p className="bb-tile-sub mt-2" role="status">{r.done}</p>}
              {(payload.rsvp.allowUpdates || r.isPreview) ? (
                <button type="button" className="bb-btn-ghost mt-4" onClick={r.startEditing}><Icon name="edit" className="h-4 w-4" /> Change my answer</button>
              ) : <p className="bb-tile-sub mt-3">To change your answer, please contact {d.hosts || 'your host'}.</p>}
            </div>
          ) : (
            <form ref={formRef} className="mt-4 space-y-5" onSubmit={(e) => r.submit(e, { declined: 'We’ll miss you! Thank you for letting us know.', saved: `Yay! ${d.first} can’t wait to see you.` })} noValidate>
              <div className="bb-choices" role="radiogroup" aria-label="Will you attend?">
                {CHOICES.map(([value, title, note]) => (
                  <button key={value} type="button" role="radio" aria-checked={r.status === value} className="bb-choice" onClick={() => r.setStatus(value)}>
                    <span className="bb-choice-title">{title}</span>
                    <span className="bb-choice-note">{note}</span>
                  </button>
                ))}
              </div>
              {r.errors.status && <p className="bb-error">{r.errors.status}</p>}

              {r.needsIdentity && !r.isPreview && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="bb-field"><span>Your name</span><input className="bb-input" value={r.form.name} onChange={(e) => r.setField('name', e.target.value)} autoComplete="name" />{r.errors.name && <em className="bb-error">{r.errors.name}</em>}</label>
                  <label className="bb-field"><span>Email</span><input className="bb-input" type="email" value={r.form.email} onChange={(e) => r.setField('email', e.target.value)} autoComplete="email" />{r.errors.email && <em className="bb-error">{r.errors.email}</em>}</label>
                </div>
              )}

              {r.status === 'ACCEPTED' && payload.rsvp.collectAttendingCount && (
                <div className="bb-field">
                  <span>How many of you are coming?</span>
                  <div className="bb-stepper">
                    <button type="button" aria-label="One fewer" onClick={() => r.setCount(Math.max(1, r.count - 1))} disabled={r.count <= 1}>−</button>
                    <output aria-live="polite">{Math.min(r.count, r.maxParty)}</output>
                    <button type="button" aria-label="One more" onClick={() => r.setCount(Math.min(r.maxParty, r.count + 1))} disabled={r.count >= r.maxParty}>+</button>
                  </div>
                  <small className="bb-tile-sub">Up to {r.maxParty} {r.maxParty === 1 ? 'person' : 'people'} on this invitation.</small>
                  {r.errors.attendingCount && <em className="bb-error">{r.errors.attendingCount}</em>}
                </div>
              )}

              {payload.rsvp.collectDietary && r.status !== 'DECLINED' && (
                <label className="bb-field"><span>Food preferences or allergies</span><input className="bb-input" value={r.form.dietary} onChange={(e) => r.setField('dietary', e.target.value)} maxLength={300} placeholder="e.g. vegetarian, no nuts" /></label>
              )}
              {payload.rsvp.collectMessage && (
                <label className="bb-field"><span>A birthday wish for {d.first} (optional)</span><textarea className="bb-input min-h-24" value={r.form.message} onChange={(e) => r.setField('message', e.target.value)} maxLength={500} placeholder="It appears on the wishes wall in your invitation" /></label>
              )}

              {r.errors.form && <p className="bb-error" role="alert">{r.errors.form}</p>}
              <button type="submit" className="bb-btn w-full justify-center" disabled={r.busy}>{r.busy ? 'Sending…' : 'Send my RSVP'}</button>
            </form>
          )}
        </div>
      </div>
    </Shell>
  );
}

// ------------------------------------------------------------------ footer

export function FooterSection({ section }: BbSectionProps) {
  const { d, values } = useBb();
  return (
    <footer data-bb="footer" className="bb-footer">
      <AgeNumber value={d.age ? String(d.age) : '★'} className="bb-age-sm" decorative />
      <p className="bb-footer-line">{copy(section, 'body', values, 'See you at the party!')}</p>
      <p className="bb-name bb-footer-name">{d.name}</p>
      {(d.contactName || d.contactPhone || d.contactEmail) && (
        <div className="mt-5 flex flex-wrap justify-center gap-3 text-sm">
          {d.contactName && <span className="bb-tile-sub">Questions? Ask {d.contactName}</span>}
          {d.contactPhone && <a className="bb-chip" href={`tel:${d.contactPhone.replace(/\s/g, '')}`}><Icon name="phone" className="h-4 w-4" /> {d.contactPhone}</a>}
          {d.contactEmail && <a className="bb-chip" href={`mailto:${d.contactEmail}`}><Icon name="mail" className="h-4 w-4" /> {d.contactEmail}</a>}
        </div>
      )}
    </footer>
  );
}
