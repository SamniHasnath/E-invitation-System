/**
 * The Nikkah Bloom hero: the reference scene, live. A dusk sky with moon and stars, a
 * mosque skyline and palms in parallax, Three.js sky-lanterns and rose petals, sheer
 * curtains and swinging brass lanterns, and the ivory mihrab invitation card in the
 * middle (tilts in 3D), crowned with blooming roses. Quran, tasbih, candles and the
 * "a day of prayers" plaque sit on the table in front.
 */
import type { CSSProperties } from 'react';
import { copy, NB_SCENE_PHOTO, useNb } from './data';
import { ArchCardFrame, Candle, Curtain, HangingLantern, HeartDivider, Moon, Mosque, NbIcon, Palm, QuranAndTasbih, RoseSpray, SPRAY_CORNER, SPRAY_SMALL, TableLantern } from './art';
import { FallingPetals, Tilt, useParallax } from './motion';
import { NikkahSky } from './NikkahSky';
import type { SiteSection } from '../types';

const depth = (d: number, s = 0): CSSProperties => ({ '--d': d, '--s': s } as CSSProperties);
const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

/**
 * Photo backdrop: a soft, blurred wash of the photo fills wide screens, and the sharp photo
 * sits in the middle (full-bleed on phones) moving gently with the parallax.
 */
function PhotoScene() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <img src={NB_SCENE_PHOTO} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-90 blur-2xl saturate-125" />
      <div className="absolute inset-0 bg-[#fbeee6]/30" />
      <img
        src={NB_SCENE_PHOTO}
        alt=""
        fetchPriority="high"
        className="nb-layer nb-photo inset-0 h-full w-full scale-[1.06] object-cover @3xl:left-1/2 @3xl:w-auto @3xl:max-w-none @3xl:-translate-x-1/2 @3xl:scale-[1.03] @3xl:[mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]"
        style={depth(6, 0.18)}
      />
      {/* warm glow so the live card reads clearly over the photographed one */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 42% 46% at 50% 48%, rgb(255 246 236 / .55), transparent 70%)' }} />
    </div>
  );
}

export function Hero({ section, opened, onScrollNext }: { section: SiteSection; opened: boolean; onScrollNext: () => void }) {
  const { d, values, calm, rose } = useNb();
  const ref = useParallax<HTMLElement>(!calm);
  const showDate = section.config?.showDate !== false;
  const photo = section.config?.scene !== 'illustration';

  return (
    <section ref={ref} className={`nb-section relative min-h-[var(--nb-vh)] overflow-hidden ${opened ? 'go' : ''}`} aria-label="Invitation">
      {photo ? <PhotoScene /> : (
        <>
        {/* ---------------------------------------------------------------- sky & skyline */}
        <div className="nb-sky absolute inset-0" />
        {Array.from({ length: 22 }, (_, i) => (
          <span key={i} className="nb-twinkle absolute rounded-full bg-white" style={{ left: `${(i * 41 + 5) % 100}%`, top: `${(i * 23) % 34}%`, width: i % 4 ? 2 : 3, height: i % 4 ? 2 : 3, animationDelay: `${-i * 0.37}s`, boxShadow: '0 0 6px #fff' }} aria-hidden="true" />
        ))}
        <div className="nb-layer top-[5%] right-[9%] w-[13%] min-w-12 max-w-24" style={depth(4, 0.15)}><Moon className="w-full" /></div>
        <div className="nb-layer right-[-24%] bottom-[calc(clamp(160px,44cqw,200px)+10px)] w-[92%] max-w-[760px] @3xl:right-[2%] @3xl:bottom-[30%] @3xl:w-[48%]" style={depth(8, 0.25)}>
          <Mosque className="w-full" tone="#c7a2b6" far />
        </div>
        <div className="nb-layer right-[-10%] bottom-[calc(clamp(160px,44cqw,200px)-8px)] w-[70%] max-w-[560px] @3xl:right-[10%] @3xl:bottom-[27%] @3xl:w-[34%]" style={depth(12, 0.3)}>
          <Mosque className="w-full" tone="#a77f98" />
        </div>
        <div className="nb-layer right-[58%] bottom-[calc(clamp(160px,44cqw,200px)-4px)] w-[18%] max-w-[120px] @3xl:right-[44%] @3xl:bottom-[29%] @3xl:w-[8%]" style={depth(14, 0.32)}><Palm className="w-full" tone="#8f708a" /></div>
        <div className="nb-layer right-[-4%] bottom-[28%] hidden w-[9%] @3xl:block" style={depth(16, 0.32)}><Palm className="w-full" tone="#7e6279" /></div>
        <div className="nb-layer left-[30%] bottom-[29%] hidden w-[7%] @3xl:block" style={depth(13, 0.3)}><Palm className="w-full" tone="#957891" /></div>
        {/* warm haze at the horizon */}
        <div className="absolute inset-x-0 bottom-[clamp(140px,40cqw,190px)] h-[120px] @3xl:bottom-[22%] @3xl:h-[18%]" style={{ background: 'linear-gradient(180deg, transparent, rgb(255 226 200 / .55) 60%, rgb(250 232 214 / .9))' }} />
        </>
      )}

      <NikkahSky className="absolute inset-0" rose={rose} calm={calm} />

      {/* ---------------------------------------------------------------- drapes & lanterns */}
      <div className={`nb-layer top-0 left-0 h-full w-[30%] max-w-[300px] @3xl:block @3xl:w-[18%] ${photo ? 'hidden' : ''}`} style={depth(22)}>
        <Curtain className="h-full w-full" />
      </div>
      <div className="nb-layer top-0 right-0 hidden h-full w-[18%] max-w-[300px] @3xl:block" style={depth(22)}>
        <Curtain className="h-full w-full" flip />
      </div>
      <div className="nb-layer top-[-1%] left-[1%] z-20 w-[14%] max-w-[110px] @3xl:left-[13%] @3xl:w-[7%]" style={depth(30)}>
        <HangingLantern className="w-full" chain={260} />
      </div>
      <div className="nb-layer top-[-4%] left-[-3%] z-20 w-[11%] max-w-[80px] @3xl:left-[6%] @3xl:w-[5%]" style={depth(26)}>
        <HangingLantern className="w-full" chain={60} delay={-1.8} tassel={false} />
      </div>
      <div className="nb-layer top-[-3%] right-[1%] z-0 w-[11%] max-w-[110px] @3xl:right-[12%] @3xl:z-20 @3xl:w-[7%]" style={depth(30)}>
        <HangingLantern className="w-full" chain={110} delay={-3.1} />
      </div>
      <div className="nb-layer top-[-3%] right-[22%] hidden w-[5%] max-w-[80px] @3xl:block" style={depth(24)}>
        <HangingLantern className="w-full" chain={40} delay={-0.9} tassel={false} />
      </div>

      {/* ---------------------------------------------------------------- the card */}
      <div className={photo
        ? 'relative z-10 flex justify-center pt-[clamp(96px,15vh,150px)] pb-[clamp(170px,46cqw,220px)] @3xl:pt-[clamp(80px,11vh,120px)] @3xl:pb-[200px]'
        : 'relative z-10 flex justify-end pt-[clamp(70px,10vh,120px)] pr-[4%] pb-[clamp(230px,62cqw,260px)] @xl:justify-center @xl:pr-0 @3xl:pb-[280px]'}>
        <Tilt max={7} className={`nb-card-in relative max-w-[440px] @xl:w-[440px] ${photo ? 'w-[88%]' : 'w-[78%]'}`}>
          <ArchCardFrame className="absolute inset-0 h-full w-full drop-shadow-[0_24px_40px_rgba(90,40,60,.28)]" />
          <RoseSpray spray={SPRAY_CORNER} bloom className="nb-breathe pointer-events-none absolute -top-[15%] -left-[30%] z-10 w-[64%]" />
          <RoseSpray spray={SPRAY_SMALL} bloom viewBox="0 0 80 70" className="pointer-events-none absolute -right-[7%] -bottom-[2%] z-10 w-[26%] -scale-x-100" />
          <div className="relative flex flex-col items-center px-[9%] pt-[24%] pb-[9%] text-center">
            <p lang="ar" dir="rtl" className="nb-rise nb-arabic text-[clamp(17px,5cqw,24px)] leading-none text-(--nb-gold-dark)" style={delay(0.9)}>{d.bismillah}</p>
            <p className="nb-rise mt-3 max-w-[30ch] text-[clamp(13px,3.6cqw,16.5px)] leading-snug font-semibold text-(--nb-ink)" style={delay(1.1)}>{d.blessing}</p>
            <h1 className="nb-rise nb-script nb-foil mt-1 text-[clamp(56px,17cqw,92px)] leading-[1.05]" style={delay(1.35)}>
              {d.ceremonyTitle}
            </h1>
            <p className="nb-rise nb-caps -mt-1 text-[clamp(11px,3.2cqw,14px)] font-semibold text-(--nb-gold-dark)" style={delay(1.6)}>{d.ceremonyOf}</p>
            <p className="nb-rise nb-script nb-rose-foil mt-1 text-[clamp(32px,10cqw,60px)] leading-[1.2] whitespace-nowrap" style={delay(1.85)}>
              {d.bride} <span className="text-[.8em]">&amp;</span> {d.groom}
            </p>
            <p className="nb-rise mt-1 max-w-[24ch] text-[clamp(14px,4cqw,18px)] leading-snug font-semibold text-(--nb-rose-deep) italic" style={delay(2.1)}>
              {copy(section, 'subtitle', values, d.tagline)}
            </p>
            <HeartDivider className="nb-rise mt-3 w-[62%]" />
            {showDate && (
              <div className="nb-rise mt-3 grid w-full grid-cols-3 divide-x divide-(--nb-gold)/40 text-[clamp(11.5px,3.2cqw,14px)] leading-snug font-semibold" style={delay(2.35)}>
                <div className="flex flex-col items-center px-1">
                  <NbIcon name="calendar" className="mb-1 h-5 w-5 text-(--nb-rose)" />
                  <span>{d.weekday}</span>
                  <span>{d.dayMonthYear}</span>
                </div>
                <div className="flex flex-col items-center px-1">
                  <NbIcon name="clock" className="mb-1 h-5 w-5 text-(--nb-rose)" />
                  <span>{d.time}</span>
                  <span>{d.timeNote}</span>
                </div>
                <div className="flex flex-col items-center px-1">
                  <NbIcon name="pin" className="mb-1 h-5 w-5 text-(--nb-rose)" />
                  <span>{d.venue}</span>
                  {d.address && <span className="line-clamp-2">{d.address}</span>}
                </div>
              </div>
            )}
            <p className="nb-rise mt-4 max-w-[30ch] text-[clamp(13px,3.6cqw,16px)] leading-snug font-semibold text-(--nb-rose-deep) italic" style={delay(2.6)}>{d.presenceNote}</p>
            <div className="nb-rise relative mt-4 w-[78%]" style={delay(2.85)}>
              <svg viewBox="0 0 260 110" className="w-full" aria-hidden="true">
                <ellipse cx="130" cy="55" rx="120" ry="44" fill="#fffdf8" stroke="var(--nb-gold)" strokeWidth="1.4" />
                <ellipse cx="130" cy="55" rx="112" ry="37" fill="none" stroke="var(--nb-gold)" strokeWidth=".6" strokeDasharray="2 4" />
              </svg>
              <RoseSpray spray={SPRAY_SMALL} bloom viewBox="0 0 80 70" className="absolute top-[18%] -left-[6%] w-[24%]" />
              <RoseSpray spray={SPRAY_SMALL} bloom viewBox="0 0 80 70" className="absolute top-[18%] -right-[6%] w-[24%] -scale-x-100" />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[clamp(13px,3.6cqw,16px)] font-semibold text-(--nb-gold-dark) italic">With Love,</span>
                <span className="max-w-[70%] text-[clamp(13px,3.6cqw,16px)] leading-tight font-bold text-(--nb-ink) italic">{d.families}</span>
              </div>
            </div>
          </div>
        </Tilt>
      </div>

      {/* ---------------------------------------------------------------- the table */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[clamp(160px,44cqw,200px)]" aria-hidden="true">
        {!photo && (<>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgb(251 241 232 / 0) 0%, #f6e5da 30%, #f1d9ce 100%)' }} />
        <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 top-[14%] h-[40%] w-full opacity-70">
          <path d="M0 20 C 60 0 120 40 200 18 C 280 0 340 36 400 14 V60 H0 Z" fill="#fff7f2" />
        </svg>
        <div className="nb-layer bottom-[8%] left-[-3%] w-[52%] max-w-[330px] @3xl:left-[16%] @3xl:w-[24%]" style={depth(-10)}>
          <QuranAndTasbih className="w-full" />
        </div>
        <svg viewBox="0 0 120 80" className="absolute bottom-[46%] left-[4%] w-[14%] max-w-[120px] @3xl:left-[10%] @3xl:w-[8%]" overflow="visible">
          <Candle x={10} y={78} h={46} w={20} />
          <Candle x={40} y={78} h={30} w={18} />
        </svg>
        <TableLantern className="absolute right-[4%] bottom-[52%] w-[13%] max-w-[110px] @3xl:right-[16%] @3xl:w-[6%]" />
        </>)}
        {photo && <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, transparent 40%, rgb(60 30 30 / .18))' }} />}
        <div className="nb-layer right-[2%] bottom-[6%] w-[46%] max-w-[300px] @3xl:right-[24%] @3xl:w-[20%]" style={depth(-8)}>
          <div className="relative">
            <svg viewBox="0 0 220 110" className="w-full drop-shadow-[0_8px_14px_rgba(90,40,50,.25)]">
              <path d="M20 14 H200 Q212 14 212 26 V84 Q212 96 200 96 H20 Q8 96 8 84 V26 Q8 14 20 14 Z" fill="#fffaf3" stroke="var(--nb-gold)" strokeWidth="2" />
              <path d="M26 22 H194 Q204 22 204 32 V78 Q204 88 194 88 H26 Q16 88 16 78 V32 Q16 22 26 22 Z" fill="none" stroke="var(--nb-gold)" strokeWidth=".7" strokeDasharray="2 3" />
            </svg>
            <RoseSpray spray={SPRAY_SMALL} viewBox="0 0 80 70" className="absolute -top-[10%] -left-[6%] w-[26%]" />
            <p className="absolute inset-0 flex items-center justify-center px-[14%] text-center text-[clamp(11px,3.2cqw,15px)] leading-tight font-bold text-(--nb-rose-deep) italic">{d.plaque}</p>
          </div>
        </div>
        {/* scattered petals on the cloth */}
        {!photo && Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="absolute rounded-[80%_0_80%_0]" style={{ left: `${8 + i * 10.5}%`, bottom: `${6 + ((i * 17) % 26)}%`, width: 10 + (i % 3) * 3, height: 12 + (i % 3) * 3, transform: `rotate(${i * 47}deg)`, background: 'radial-gradient(circle at 30% 30%, #fff3f1, var(--nb-rose-soft))', opacity: 0.9 }} />
        ))}
      </div>

      <FallingPetals n={calm ? 0 : 16} seed={2} />

      <button
        type="button"
        onClick={onScrollNext}
        className="absolute bottom-[calc(clamp(160px,44cqw,200px)+14px)] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center rounded-full bg-[#fffaf3]/85 px-4 py-1.5 shadow-md ring-1 ring-(--nb-gold)/60 backdrop-blur-sm"
      >
        <span className="nb-caps text-[9.5px] font-semibold text-(--nb-gold-dark)">Scroll</span>
        <svg viewBox="0 0 20 20" className="nb-nudge -mt-0.5 h-4 w-4 text-(--nb-rose)" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7l6 6 6-6" /></svg>
      </button>
    </section>
  );
}
