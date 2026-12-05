import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { SiteTheme } from './types';
import { alpha } from './theme';
import { Particles } from './Decorations';

interface OpeningProps {
  theme: SiteTheme;
  title: string;
  subtitle: string;
  monogram: string;
  guestName?: string | null;
  embedded: boolean;
  reduceMotion: boolean;
  onDone: () => void;
}

/**
 * Animated opening screen. Four styles, chosen by the template theme:
 *   envelope (3D flap opens, card rises) · curtain · gate (3D doors) · fade (monogram)
 * Always skippable; reduced-motion users get a simple fade.
 */
export function Opening({ theme, title, subtitle, monogram, guestName, embedded, reduceMotion, onDone }: OpeningProps) {
  const [opening, setOpening] = useState(false);
  const [visible, setVisible] = useState(true);
  const position = embedded ? 'absolute' : 'fixed';
  const kind = reduceMotion ? 'fade' : theme.opening;

  const open = () => {
    if (opening) return;
    setOpening(true);
    setTimeout(() => setVisible(false), kind === 'fade' ? 500 : 1500);
  };

  useEffect(() => {
    if (kind !== 'fade') return;
    const t = setTimeout(open, 2600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') && open();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  const label = (
    <div className="text-center">
      {guestName && <p className="mb-2 text-sm italic" style={{ color: alpha(theme.text, 0.75) }}>Dear {guestName},</p>}
      <p className="s-heading text-[calc(1.9rem*var(--s-heading-scale))] @md:text-[calc(2.4rem*var(--s-heading-scale))]">{title}</p>
      <p className="s-eyebrow mt-3">{subtitle}</p>
    </div>
  );

  return (
    <AnimatePresence onExitComplete={onDone}>
      {visible && (
        <motion.div
          className="inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden"
          style={{ position, background: kind === 'curtain' || kind === 'gate' ? 'transparent' : theme.background }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
          onClick={open}
          role="button"
          tabIndex={0}
          aria-label="Open the invitation"
        >
          {kind === 'envelope' && <Envelope theme={theme} opening={opening} monogram={monogram}>{label}</Envelope>}
          {kind === 'curtain' && <Curtain theme={theme} opening={opening}>{label}</Curtain>}
          {kind === 'gate' && <Gate theme={theme} opening={opening} monogram={monogram}>{label}</Gate>}
          {kind === 'fade' && (
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: opening ? 0 : 1, scale: opening ? 1.04 : 1 }} transition={{ duration: 0.9 }} className="relative px-8">
              <Particles theme={theme} density={0.6} />
              <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full" style={{ border: `1px solid ${theme.accent}` }}>
                <span className="s-heading text-3xl">{monogram}</span>
              </div>
              {label}
            </motion.div>
          )}
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setVisible(false); }}
            className="absolute bottom-5 right-5 rounded-full px-4 py-2 text-xs font-semibold tracking-wide"
            style={{ background: alpha(theme.surface, 0.8), color: theme.text, border: `1px solid ${alpha(theme.accent, 0.4)}`, zIndex: 3 }}
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function TapHint({ theme }: { theme: SiteTheme }) {
  return (
    <motion.p className="mt-8 text-center text-xs font-semibold uppercase tracking-[0.3em]" style={{ color: theme.accent }} animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 2, repeat: Infinity }}>
      Tap to open
    </motion.p>
  );
}

function Envelope({ theme, opening, monogram, children }: { theme: SiteTheme; opening: boolean; monogram: string; children: React.ReactNode }) {
  const paper = theme.surface;
  const edge = alpha(theme.accent, 0.45);
  return (
    <div className="flex w-full flex-col items-center px-6">
      <div className="relative w-full max-w-[420px]" style={{ perspective: 1200, aspectRatio: '1.45 / 1' }}>
        {/* letter card rising */}
        <motion.div
          className="absolute inset-x-[6%] top-[8%] bottom-[6%] flex items-center justify-center rounded-md p-5"
          style={{ background: theme.background, border: `1px solid ${edge}`, boxShadow: '0 10px 30px -12px rgb(0 0 0 / 0.25)' }}
          animate={{ y: opening ? '-58%' : 0 }}
          transition={{ delay: 0.55, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
        {/* envelope body (front pocket) */}
        <div className="absolute inset-0 rounded-md" style={{ background: `linear-gradient(160deg, ${paper}, ${alpha(theme.accent, 0.18)})`, border: `1px solid ${edge}`, clipPath: 'polygon(0 30%, 50% 62%, 100% 30%, 100% 100%, 0 100%)', zIndex: 2 }} />
        {/* flap */}
        <motion.div
          className="absolute inset-x-0 top-0 h-[62%] origin-top"
          style={{ background: `linear-gradient(180deg, ${alpha(theme.primary, 0.92)}, ${theme.primary})`, clipPath: 'polygon(0 0, 100% 0, 50% 100%)', zIndex: opening ? 0 : 3, backfaceVisibility: 'hidden' }}
          animate={{ rotateX: opening ? 180 : 0 }}
          transition={{ duration: 0.6, ease: 'easeInOut' }}
        />
        {/* wax seal */}
        <motion.div
          className="absolute left-1/2 top-[52%] flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
          style={{ background: `radial-gradient(circle at 35% 30%, ${alpha(theme.accent, 0.95)}, ${theme.accent})`, boxShadow: '0 4px 14px rgb(0 0 0 / 0.3)', zIndex: 4 }}
          animate={{ scale: opening ? 0 : 1, opacity: opening ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <span style={{ fontFamily: 'var(--s-heading)', color: theme.surface, fontSize: 20 }}>{monogram}</span>
        </motion.div>
      </div>
      {!opening && <TapHint theme={theme} />}
    </div>
  );
}

function Curtain({ theme, opening, children }: { theme: SiteTheme; opening: boolean; children: React.ReactNode }) {
  const fabric = `repeating-linear-gradient(90deg, ${theme.primary} 0 18px, ${alpha(theme.primary, 0.82)} 18px 34px)`;
  return (
    <>
      <motion.div className="absolute inset-0 z-0 flex flex-col items-center justify-center" style={{ background: theme.background }} animate={{ opacity: opening ? 0 : 1 }} transition={{ delay: 0.6, duration: 0.6 }}>
        <div className="relative z-[2] rounded-[var(--s-radius)] px-8 py-6" style={{ background: alpha(theme.surface, 0.9) }}>{children}</div>
        {!opening && <div className="relative z-[2]"><TapHint theme={theme} /></div>}
      </motion.div>
      {[0, 1].map((side) => (
        <motion.div
          key={side}
          className="absolute inset-y-0 z-[1] w-1/2"
          style={{ left: side ? '50%' : 0, background: fabric, boxShadow: side ? 'inset 20px 0 30px rgb(0 0 0 / 0.25)' : 'inset -20px 0 30px rgb(0 0 0 / 0.25)', opacity: 0.97 }}
          initial={{ x: 0 }}
          animate={{ x: opening ? (side ? '100%' : '-100%') : side ? '58%' : '-58%' }}
          transition={{ duration: opening ? 1.1 : 1.2, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="absolute inset-x-0 bottom-[38%] h-3" style={{ background: theme.accent, opacity: 0.85 }} />
        </motion.div>
      ))}
      <div className="absolute inset-x-0 top-0 z-[2] h-10" style={{ background: `linear-gradient(${theme.primary}, ${alpha(theme.primary, 0)})` }} />
    </>
  );
}

function Gate({ theme, opening, monogram, children }: { theme: SiteTheme; opening: boolean; monogram: string; children: React.ReactNode }) {
  const door = (side: number) => (
    <motion.div
      key={side}
      className="absolute inset-y-0 z-[2] flex w-1/2 items-center"
      style={{ left: side ? '50%' : 0, transformOrigin: side ? 'right center' : 'left center', background: `linear-gradient(${side ? 270 : 90}deg, ${theme.primary}, ${alpha(theme.primary, 0.9)})`, justifyContent: side ? 'flex-start' : 'flex-end', backfaceVisibility: 'hidden' }}
      animate={{ rotateY: opening ? (side ? 105 : -105) : 0 }}
      transition={{ duration: 1.3, ease: [0.65, 0, 0.35, 1] }}
    >
      <div className="absolute inset-5 rounded-t-full" style={{ border: `1.5px solid ${alpha(theme.accent, 0.75)}` }} />
      <div className="absolute inset-9 rounded-t-full" style={{ border: `1px solid ${alpha(theme.accent, 0.4)}` }} />
      <span className="relative mx-3 h-10 w-2 rounded-full" style={{ background: theme.accent }} />
    </motion.div>
  );
  return (
    <div className="absolute inset-0" style={{ perspective: 1600 }}>
      <motion.div className="absolute inset-0 z-[1] flex flex-col items-center justify-center px-6" style={{ background: theme.background }} animate={{ opacity: opening ? 0 : 1 }} transition={{ delay: 0.9, duration: 0.5 }}>
        {children}
      </motion.div>
      {door(0)}
      {door(1)}
      {!opening && (
        <div className="absolute inset-0 z-[3] flex flex-col items-center justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full" style={{ background: theme.accent, boxShadow: `0 0 0 6px ${alpha(theme.accent, 0.3)}` }}>
            <span style={{ fontFamily: 'var(--s-heading)', color: theme.primary, fontSize: 28 }}>{monogram}</span>
          </div>
          <TapHint theme={theme} />
        </div>
      )}
    </div>
  );
}
