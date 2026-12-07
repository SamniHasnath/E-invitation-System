import { useState } from 'react';
import { motion } from 'framer-motion';
import { SafeLottie } from './SafeLottie';
import { WAX_SEAL_LOTTIE } from './lottieData';

export function Envelope3D({
  bride,
  groom,
  guestName,
  subtitle,
  embedded = false,
  onOpen,
}: {
  bride: string;
  groom: string;
  guestName?: string | null;
  subtitle?: string | null;
  embedded?: boolean;
  onOpen: () => void;
}) {
  const [opening, setOpening] = useState(false);

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    window.setTimeout(onOpen, 880);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6 } }}
      className={`${embedded ? 'absolute' : 'fixed'} inset-0 z-50 flex items-center justify-center p-4`}
      style={{
        background:
          'radial-gradient(80% 70% at 50% 45%, rgba(45, 29, 62, 0.96) 0%, rgba(14, 11, 20, 0.99) 75%)',
        backdropFilter: 'blur(14px)',
      }}
    >
      <div className="ev-env-perspective w-full max-w-[440px]">
        <motion.div
          animate={opening ? { scale: 1.05, y: -14, opacity: 0 } : { scale: 1, y: 0, opacity: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="ev-env-body relative mx-auto aspect-[4/3] w-full rounded-2xl border border-[#f5e6cc]/25 bg-gradient-to-br from-[#231932] via-[#171122] to-[#0f0b17] p-6 text-center"
        >
          <div className="ev-env-sheen pointer-events-none absolute inset-0 rounded-2xl" />

          {/* CSS 3D Top Flap */}
          <motion.div
            animate={opening ? { rotateX: 165 } : { rotateX: 0 }}
            transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
            className="ev-env-flap pointer-events-none absolute inset-x-0 top-0 h-[54%] rounded-t-2xl border-b border-[#f5e6cc]/25 bg-gradient-to-b from-[#2c1f3d] to-[#1a1326]"
            style={{ clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }}
          />

          {/* Inner rising invitation card */}
          <motion.div
            animate={opening ? { y: -56, scale: 1.03 } : { y: 0, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full flex-col items-center justify-between rounded-xl border border-[#f5e6cc]/20 bg-[#140f1d]/90 px-5 py-6"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-[#e5a9b4]">
              {subtitle || 'You are cordially invited'}
            </p>

            <div>
              <h2 className="ev-serif ev-foil text-3xl font-semibold tracking-wide sm:text-4xl">
                {bride} &amp; {groom}
              </h2>
              {guestName && (
                <p className="mt-2 text-xs text-[#f7efe6]/80">
                  Prepared for <span className="font-semibold text-[#f5e6cc]">{guestName}</span>
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpen}
              className="group relative flex items-center gap-3 rounded-full border border-[#f5e6cc]/40 bg-[#251b36]/90 px-5 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#f5e6cc] shadow-lg transition hover:border-[#e5a9b4] hover:bg-[#312346]"
            >
              <span className="h-7 w-7 shrink-0">
                <SafeLottie
                  src={WAX_SEAL_LOTTIE}
                  loop
                  fallback={
                    <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#e5a9b4]" fill="currentColor" aria-hidden="true">
                      <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
                    </svg>
                  }
                />
              </span>
              <span>Open Invitation</span>
            </button>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
