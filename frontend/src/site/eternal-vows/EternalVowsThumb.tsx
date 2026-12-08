import type { SiteTheme } from '../types';

export function EternalVowsThumb({ theme, className = 'aspect-[4/3]' }: { theme: SiteTheme; className?: string }) {
  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(100% 85% at 50% 30%, #2a1d3d 0%, ${theme.background || '#0E0B14'} 75%)`,
      }}
      aria-hidden="true"
    >
      <img
        src="/templates/noor-e-nikah/01_bride_and_groom_hero.jpg"
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, rgba(14,11,20,0.35) 0%, rgba(14,11,20,0.78) 100%)',
        }}
      />

      {/* 3D Gold & Rose Ring Halo */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#f5e6cc]/45 shadow-[0_0_30px_rgba(229,169,180,0.35)]"
        style={{ transform: 'translate(-50%, -50%) rotateX(58deg) rotateZ(-18deg)' }}
      />
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#e5a9b4]/55"
        style={{ transform: 'translate(-44%, -46%) rotateX(62deg) rotateZ(24deg)' }}
      />

      <div className="relative flex h-full flex-col items-center justify-center px-4 text-center">
        <span className="mb-1.5 rounded-full border border-[#f5e6cc]/30 bg-black/40 px-2.5 py-0.5 text-[7px] font-semibold uppercase tracking-[0.26em] text-[#e5a9b4] backdrop-blur-sm">
          3D · Anime · Music
        </span>
        <p
          className="text-[clamp(16px,4vw,24px)] font-semibold leading-tight text-[#f5e6cc] drop-shadow"
          style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Aanya &amp; Rohan
        </p>
        <p className="mt-1 text-[7px] uppercase tracking-[0.22em] text-[#f7efe6]/85">
          14 August 2027 · Colombo
        </p>
      </div>
    </div>
  );
}
