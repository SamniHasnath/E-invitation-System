/** Mirrors backend/src/site/site.constants.ts — the renderer vocabulary. */
export const HEADING_FONTS = [
  'Playfair Display', 'Cormorant Garamond', 'Great Vibes', 'Parisienne', 'Dancing Script', 'Cinzel', 'Bodoni Moda',
  'DM Serif Display', 'Amiri', 'Fredoka', 'Montserrat', 'Space Grotesk', 'Poppins', 'Inter',
] as const;
export const BODY_FONTS = ['Inter', 'Lora', 'Montserrat', 'Poppins', 'Nunito', 'DM Sans', 'Cormorant Garamond'] as const;
export const DECORATIONS = ['none', 'florals', 'gold-frame', 'confetti', 'balloons', 'geometric', 'waves', 'hearts', 'stars', 'leaves'] as const;
export const HERO_LAYOUTS = ['centered', 'split', 'fullbleed', 'framed', 'arch'] as const;
export const OPENINGS = ['none', 'envelope', 'curtain', 'fade', 'gate'] as const;
export const ANIMATION_LEVELS = ['none', 'subtle', 'rich'] as const;
export const RADII = ['none', 'soft', 'round'] as const;
export const PRESETS = [
  'classic', 'floral', 'royal', 'minimal', 'luxury', 'modern', 'beach', 'romantic', 'traditional',
  'kids', 'neon', 'party', 'silver', 'golden', 'corporate', 'corporate-elegance', 'tech', 'gala', 'nikah', 'noor-e-nikah', 'seaside-promise', 'muslim-engagement', 'nikkah-bloom', 'birthday-bash', 'thirumanam', 'eternal-vows',
] as const;

export interface SiteTheme {
  preset: (typeof PRESETS)[number];
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  headingFont: (typeof HEADING_FONTS)[number];
  bodyFont: (typeof BODY_FONTS)[number];
  decoration: (typeof DECORATIONS)[number];
  heroLayout: (typeof HERO_LAYOUTS)[number];
  opening: (typeof OPENINGS)[number];
  animation: (typeof ANIMATION_LEVELS)[number];
  radius: (typeof RADII)[number];
  effects3d: boolean;
  darkMode: boolean;
}

export const DEFAULT_THEME: SiteTheme = {
  preset: 'classic', primary: '#4B382D', accent: '#B99A70', background: '#F8F5F0', surface: '#FFFFFF', text: '#3A2E27',
  headingFont: 'Playfair Display', bodyFont: 'Inter', decoration: 'gold-frame', heroLayout: 'centered', opening: 'envelope',
  animation: 'subtle', radius: 'soft', effects3d: true, darkMode: false,
};

export interface SiteSection {
  id: string;
  type: string;
  title: string | null;
  subtitle: string | null;
  body: string | null;
  config: Record<string, unknown>;
  style: Record<string, unknown>;
}

export interface SiteGuest {
  name: string;
  phone?: string | null;
  companyName?: string | null;
  jobTitle?: string | null;
  partySize: number;
  rsvpStatus: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'MAYBE';
  attendingCount: number | null;
  dietary: string | null;
  rsvpMessage: string | null;
  respondedAt: string | null;
  /** Seating shown on the guest's personal invitation */
  tableNumber?: string | null;
}

/** The single render payload produced by the backend (site-render.ts). */
export interface SitePayload {
  mode: 'template' | 'preview' | 'live';
  slug: string | null;
  template: { id: string; name: string; style: string | null; category: { slug: string; name: string } | null };
  theme: SiteTheme;
  sections: SiteSection[];
  fields: { key: string; label: string; type: string }[];
  values: Record<string, unknown>;
  rsvp: {
    allowOpenRsvp: boolean; collectAttendingCount: boolean; collectDietary: boolean; collectMessage: boolean; allowUpdates: boolean; maxPartySize: number;
    open: boolean; reason: string | null; deadline: string | null;
  };
  guest: SiteGuest | null;
  guestToken: string | null;
  guestLinkInvalid?: boolean;
}

export interface RsvpInput {
  status: 'ACCEPTED' | 'DECLINED' | 'MAYBE';
  guestToken?: string;
  name?: string;
  email?: string;
  phone?: string;
  companyName?: string | null;
  jobTitle?: string | null;
  attendingCount?: number;
  dietary?: string;
  message?: string;
}

export interface ListItem { time?: string; endTime?: string; title?: string; subtitle?: string; description?: string; image?: string; url?: string; icon?: string }
