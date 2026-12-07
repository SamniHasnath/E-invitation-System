/**
 * Vocabulary of the reusable invitation-website renderer.
 * The frontend renderer (frontend/src/site) implements exactly these keys,
 * so anything accepted here can be rendered there.
 */

export const SECTION_TYPES = [
  'OPENING', 'HERO', 'INTRO', 'COUNTDOWN', 'STORY', 'GALLERY', 'EVENT_DETAILS', 'SCHEDULE',
  'SPEAKERS', 'SPONSORS', 'LOCATION', 'DRESS_CODE', 'GIFTS', 'RSVP', 'FAQ', 'CONTACT', 'FOOTER', 'MUSIC', 'WISHES',
] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const FIELD_TYPES = [
  'TEXT', 'TEXTAREA', 'DATE', 'TIME', 'DATETIME', 'IMAGE', 'GALLERY', 'URL', 'NUMBER', 'SELECT', 'COLOR', 'EMAIL', 'PHONE', 'LIST',
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

/**
 * Field keys bound to columns of the customer's Event (single source of truth).
 * Values for these keys are stored on the Event; everything else lives in Invitation.content.
 * A template field using one of these keys must use the listed type.
 */
export const CORE_FIELDS = {
  title: { column: 'title', type: 'TEXT' },
  hostNames: { column: 'hostNames', type: 'TEXT' },
  message: { column: 'message', type: 'TEXTAREA' },
  eventDate: { column: 'eventDate', type: 'DATETIME' },
  endDate: { column: 'endDate', type: 'DATETIME' },
  venue: { column: 'venue', type: 'TEXT' },
  venueAddress: { column: 'venueAddress', type: 'TEXTAREA' },
  mapUrl: { column: 'mapUrl', type: 'URL' },
  dressCode: { column: 'dressCode', type: 'TEXT' },
  rsvpDeadline: { column: 'rsvpDeadline', type: 'DATETIME' },
  coverImage: { column: 'coverImageUrl', type: 'IMAGE' },
} as const satisfies Record<string, { column: string; type: FieldType }>;
export type CoreFieldKey = keyof typeof CORE_FIELDS;
export const isCoreKey = (k: string): k is CoreFieldKey => Object.prototype.hasOwnProperty.call(CORE_FIELDS, k);

/** Column length limits on Event, enforced for core keys regardless of the template's own limits. */
export const CORE_MAX_LENGTH: Partial<Record<CoreFieldKey, number>> = {
  title: 150, hostNames: 150, message: 2000, venue: 200, venueAddress: 300, mapUrl: 500, dressCode: 100,
};

// ----------------------------------------------------------------------- theme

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

export const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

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
  preset: 'classic',
  primary: '#4B382D',
  accent: '#B99A70',
  background: '#F8F5F0',
  surface: '#FFFFFF',
  text: '#3A2E27',
  headingFont: 'Playfair Display',
  bodyFont: 'Inter',
  decoration: 'gold-frame',
  heroLayout: 'centered',
  opening: 'envelope',
  animation: 'subtle',
  radius: 'soft',
  effects3d: true,
  darkMode: false,
};

/** Theme keys a customer may override when the template allows it. */
export const CUSTOMER_COLOR_KEYS = ['primary', 'accent', 'background', 'surface', 'text'] as const;
export const CUSTOMER_FONT_KEYS = ['headingFont', 'bodyFont'] as const;

// ------------------------------------------------------------- settings

export interface TemplateSettings {
  customer: { colors: boolean; fonts: boolean; sections: boolean };
  rsvp: { collectAttendingCount: boolean; collectDietary: boolean; collectMessage: boolean; maxPartySize: number; allowOpenRsvp: boolean };
}

export const DEFAULT_TEMPLATE_SETTINGS: TemplateSettings = {
  customer: { colors: true, fonts: false, sections: true },
  rsvp: { collectAttendingCount: true, collectDietary: false, collectMessage: true, maxPartySize: 6, allowOpenRsvp: true },
};

export interface InvitationSettings {
  allowOpenRsvp: boolean;
  collectAttendingCount: boolean;
  collectDietary: boolean;
  collectMessage: boolean;
  allowUpdates: boolean;
  maxPartySize: number;
}

export const SECTION_STYLE = {
  background: ['base', 'alt', 'accent', 'dark', 'image'],
  align: ['center', 'left'],
  animation: ['fade', 'rise', 'zoom', 'slide', 'none'],
  padding: ['sm', 'md', 'lg'],
} as const;

/** Reserved slugs that would collide with app routes or be confusing. */
export const RESERVED_SLUGS = new Set([
  'admin', 'customer', 'api', 'login', 'register', 'invite', 'i', 'uploads', 'preview', 'new', 'edit', 'settings', 'help', 'support', 'static', 'assets',
]);
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
