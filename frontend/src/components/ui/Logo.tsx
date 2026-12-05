interface LogoProps {
  tone?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  withWordmark?: boolean;
  /** Slowly rotating aura ring. Disabled automatically for reduced-motion users. */
  animated?: boolean;
}

/** InviteAura monogram + wordmark. Pure SVG/text so it stays crisp at any size. */
export function Logo({ tone = 'dark', size = 'md', withWordmark = true, animated = true }: LogoProps) {
  const color = tone === 'dark' ? 'text-cocoa' : 'text-on-brand';
  const mark = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-12 w-12' }[size];
  const text = { sm: 'text-lg', md: 'text-xl', lg: 'text-2xl' }[size];
  return (
    <span className={`group/logo inline-flex items-center gap-3 ${color}`}>
      <span className={`relative inline-block ${mark}`}>
        {/* soft glow behind the mark */}
        <span className="absolute inset-0 rounded-full bg-gold/25 blur-md transition-opacity duration-500 group-hover/logo:opacity-100 motion-safe:animate-aura-pulse" aria-hidden="true" />
        <svg viewBox="0 0 48 48" className="relative h-full w-full" aria-hidden="true">
          <circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeOpacity="0.25" />
          {/* aura ring: a gold arc with a bright head, rotating around the monogram */}
          <g className={animated ? 'motion-safe:animate-[spin_9s_linear_infinite]' : ''} style={{ transformBox: 'view-box', transformOrigin: '24px 24px' }}>
            <circle cx="24" cy="24" r="19" fill="none" className="stroke-brand" strokeWidth="1.2" strokeDasharray="70 50" strokeLinecap="round" />
            <circle cx="43" cy="24" r="1.6" className="fill-brand" />
          </g>
          <text x="24" y="29.5" textAnchor="middle" fontFamily="Open Sans, sans-serif" fontSize="14" fontWeight="700" fill="currentColor">
            IA
          </text>
        </svg>
      </span>
      {withWordmark && (
        <span className={`font-heading font-semibold ${text} tracking-tight`}>
          Invite<span className="text-gold italic">Aura</span>
        </span>
      )}
    </span>
  );
}
