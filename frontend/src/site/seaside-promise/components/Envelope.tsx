import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Grain } from './ornaments';

interface EnvelopeProps {
  initials: string;
  names: string;
  dateLine: string;
  guestName?: string;
  embedded: boolean;
  calm: boolean;
  onDone: () => void;
}

/**
 * Opening: an ivory envelope resting on sand, sealed with gold wax.
 * “Open Invitation” breaks the seal, lifts the flap in 3D, slides the card out
 * and fades into the beach.
 */
export function Envelope({ initials, names, dateLine, guestName, embedded, calm, onDone }: EnvelopeProps) {
  const [stage, setStage] = useState<'closed' | 'opening' | 'leaving'>('closed');
  const open = () => {
    if (stage !== 'closed') return;
    if (calm) { onDone(); return; }
    setStage('opening');
    setTimeout(() => setStage('leaving'), 2300);
    setTimeout(onDone, 3200);
  };
  const ease = [0.65, 0, 0.35, 1] as const;

  return (
    <AnimatePresence>
      <motion.div
        className={`sp-envelope-stage ${embedded ? 'absolute' : 'fixed'}`}
        animate={{ opacity: stage === 'leaving' ? 0 : 1 }}
        transition={{ duration: 0.9, ease: 'easeInOut' }}
        role="dialog"
        aria-modal="true"
        aria-label="Your invitation"
      >
        <Grain />
        <div className="relative flex flex-col items-center px-6">
          <motion.p
            className="sp-eyebrow mb-3"
            style={{ color: 'var(--sp-teal)' }}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: stage === 'closed' ? 1 : 0, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {guestName ? `Dear ${guestName}` : 'A letter from the shore'}
          </motion.p>
          <motion.h1
            className="sp-script mb-10 text-center text-5xl @3xl:text-6xl"
            style={{ color: 'var(--sp-teal)' }}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: stage === 'closed' ? 1 : 0, y: 0 }}
            transition={{ duration: 0.9, delay: 0.1 }}
          >
            You are Invited
          </motion.h1>

          <motion.div
            className="sp-envelope"
            initial={{ opacity: 0, y: 30, rotateX: 18 }}
            animate={stage === 'leaving' ? { opacity: 0, y: 60, scale: 0.92 } : { opacity: 1, y: 0, rotateX: stage === 'closed' ? 12 : 0 }}
            transition={{ duration: stage === 'leaving' ? 0.8 : 1.1, ease }}
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="sp-env-back" />
            <motion.div
              className="sp-env-card"
              style={{ z: 1 }}
              animate={stage === 'closed' ? { y: 0, opacity: 0 } : { y: '-62%', scale: 1.04, opacity: 1 }}
              transition={{ duration: 1.2, delay: 0.75, ease, opacity: { duration: 0.2, delay: 0.5 } }}
            >
              <p className="sp-eyebrow" style={{ fontSize: '0.55rem' }}>Together with their families</p>
              <p className="sp-script mt-2 text-3xl" style={{ color: 'var(--sp-teal)' }}>{names}</p>
              <p className="mt-2 text-[0.62rem] tracking-[0.25em] uppercase" style={{ color: 'var(--sp-muted)' }}>{dateLine}</p>
            </motion.div>
            <div className="sp-env-front" />
            <motion.div
              className="sp-env-flap"
              animate={{ rotateX: stage === 'closed' ? 0 : 178, z: stage === 'closed' ? 2 : -4, zIndex: stage === 'closed' ? 4 : 1 }}
              transition={{ rotateX: { duration: 0.9, delay: 0.25, ease }, z: { delay: 0.6, duration: 0 }, zIndex: { delay: 0.6 } }}
            >
              <div className="sp-env-flap-face" />
              <div className="sp-env-flap-inside" />
            </motion.div>
            <motion.div
              className="sp-seal"
              animate={stage === 'closed' ? { scale: 1, opacity: 1 } : { scale: 1.25, opacity: 0, rotate: -12 }}
              transition={{ duration: 0.45 }}
            >
              {initials}
            </motion.div>
          </motion.div>

          <motion.button
            type="button"
            onClick={open}
            className="sp-btn mt-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: stage === 'closed' ? 1 : 0 }}
            transition={{ duration: 0.6, delay: stage === 'closed' ? 0.6 : 0 }}
            disabled={stage !== 'closed'}
            autoFocus
          >
            Open Invitation
          </motion.button>
          <p className="mt-4 text-[0.7rem] tracking-[0.2em] uppercase" style={{ color: 'var(--sp-muted)' }}>{names}</p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
