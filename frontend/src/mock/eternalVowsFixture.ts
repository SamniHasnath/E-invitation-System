/**
 * Static fixture for the Eternal Vows 3D & Anime Portrait wedding template
 * so it is available in Vercel-only (VITE_MOCK_API=true) deployments.
 */
export const ETERNAL_VOWS_ID = 'e7e2a100-3d00-4000-a000-000000000001';

const THEME = {
  preset: 'eternal-vows',
  darkMode: true,
  primary: '#F5E6CC',
  accent: '#E5A9B4',
  background: '#0E0B14',
  surface: '#181322',
  text: '#F7EFE6',
  headingFont: 'Cormorant Garamond',
  bodyFont: 'Montserrat',
  decoration: 'florals',
  heroLayout: 'fullbleed',
  opening: 'envelope',
  animation: 'rich',
  radius: 'soft',
  effects3d: true,
};

const SECTIONS = [
  { id: 'ev-s1', type: 'OPENING', title: '{{brideName}} & {{groomName}}', subtitle: 'You are cordially invited', body: null, config: {}, style: {} },
  { id: 'ev-s2', type: 'HERO', title: '{{brideName}} & {{groomName}}', subtitle: 'Invite you to their wedding', body: null, config: { showDate: true }, style: {} },
  { id: 'ev-s3', type: 'INTRO', title: 'The Invitation', subtitle: 'With our families', body: null, config: {}, style: {} },
  { id: 'ev-s4', type: 'STORY', title: 'Our Story', subtitle: 'Written in the stars', body: null, config: {}, style: {} },
  { id: 'ev-s5', type: 'SCHEDULE', title: 'The Celebrations', subtitle: 'Wedding Programme', body: null, config: {}, style: {} },
  { id: 'ev-s6', type: 'DRESS_CODE', title: 'Guest Guide', subtitle: 'Attire & Hospitality', body: null, config: {}, style: {} },
  { id: 'ev-s7', type: 'GALLERY', title: 'Captured Moments', subtitle: 'Anime & Photo Gallery', body: null, config: {}, style: {} },
  { id: 'ev-s8', type: 'LOCATION', title: 'The Conservatory', subtitle: 'Venue & Directions', body: null, config: { showMap: true }, style: {} },
  { id: 'ev-s9', type: 'COUNTDOWN', title: 'Counting Every Heartbeat', subtitle: 'Until We Say I Do', body: null, config: {}, style: {} },
  { id: 'ev-s10', type: 'RSVP', title: 'Kindly Reply', subtitle: 'Reserve Your Seat', body: null, config: {}, style: {} },
  { id: 'ev-s11', type: 'FAQ', title: 'Good to Know', subtitle: null, body: null, config: {}, style: {} },
  { id: 'ev-s12', type: 'FOOTER', title: 'Forever Begins', subtitle: null, body: '{{closingMessage}}', config: {}, style: {} },
];

const FIELDS = [
  { key: 'brideName', label: 'Bride’s name', type: 'TEXT', groupName: 'Couple', isRequired: true, placeholder: 'Aanya', validation: { maxLength: 40 } },
  { key: 'groomName', label: 'Groom’s name', type: 'TEXT', groupName: 'Couple', isRequired: true, placeholder: 'Rohan', validation: { maxLength: 40 } },
  { key: 'brideParents', label: 'Bride’s parents', type: 'TEXT', groupName: 'Couple', placeholder: 'Mr. & Mrs. Vikram Perera' },
  { key: 'groomParents', label: 'Groom’s parents', type: 'TEXT', groupName: 'Couple', placeholder: 'Mr. & Mrs. Sanjay Fernando' },
  { key: 'bridePortrait', label: 'Bride portrait (Real or Auto-Anime)', type: 'IMAGE', groupName: 'Anime & Couple Portraits', helpText: 'Upload a real photo — Auto-Anime turns it into a custom anime portrait.' },
  { key: 'groomPortrait', label: 'Groom portrait (Real or Auto-Anime)', type: 'IMAGE', groupName: 'Anime & Couple Portraits', helpText: 'Upload a real photo — Auto-Anime turns it into a custom anime portrait.' },
  { key: 'storyImage', label: 'Couple hero portrait (Real or Auto-Anime)', type: 'IMAGE', groupName: 'Anime & Couple Portraits' },
  { key: 'message', label: 'Invitation message', type: 'TEXTAREA', groupName: 'Couple' },
  { key: 'hashtag', label: 'Wedding hashtag', type: 'TEXT', groupName: 'Couple', placeholder: '#EternalVows2027' },
  { key: 'story', label: 'How we met', type: 'TEXTAREA', groupName: 'Our story' },
  { key: 'milestones', label: 'Story milestones', type: 'LIST', groupName: 'Our story' },
  { key: 'eventDate', label: 'Wedding date & time', type: 'DATETIME', groupName: 'When & where', isRequired: true },
  { key: 'venue', label: 'Venue name', type: 'TEXT', groupName: 'When & where', isRequired: true },
  { key: 'venueAddress', label: 'Venue address', type: 'TEXTAREA', groupName: 'When & where' },
  { key: 'mapUrl', label: 'Google Maps link', type: 'URL', groupName: 'When & where' },
  { key: 'rsvpDeadline', label: 'RSVP deadline', type: 'DATETIME', groupName: 'RSVP' },
  { key: 'events', label: 'Wedding programme', type: 'LIST', groupName: 'Programme' },
  { key: 'dressCode', label: 'Dress code', type: 'TEXT', groupName: 'Guest information' },
  { key: 'dressCodeNote', label: 'Dress code note', type: 'TEXTAREA', groupName: 'Guest information' },
  { key: 'etiquette', label: 'Guest etiquette', type: 'TEXTAREA', groupName: 'Guest information' },
  { key: 'foodNote', label: 'Dining & hospitality', type: 'TEXT', groupName: 'Guest information' },
  { key: 'gallery', label: 'Anime & wedding gallery', type: 'GALLERY', groupName: 'Photos' },
  { key: 'glbModelUrl', label: 'Custom Blender GLB model URL (optional)', type: 'URL', groupName: '3D & Motion' },
  { key: 'splineSceneUrl', label: 'Custom Spline scene URL (optional)', type: 'URL', groupName: '3D & Motion' },
  { key: 'musicStyle', label: 'Built-in wedding melody', type: 'SELECT', groupName: 'Music & Audio', options: ['piano-harp', 'sufi-strings'] },
  { key: 'musicUrl', label: 'Custom wedding MP3 URL (optional)', type: 'URL', groupName: 'Music & Audio', helpText: 'Paste an https:// .mp3 audio link, or leave blank to use the built-in wedding melody.' },
  { key: 'faqs', label: 'Questions & answers', type: 'LIST', groupName: 'Extras' },
  { key: 'closingMessage', label: 'Closing note', type: 'TEXTAREA', groupName: 'Extras' },
];

const SAMPLE_VALUES = {
  brideName: 'Aanya',
  groomName: 'Rohan',
  title: 'Aanya & Rohan’s Wedding',
  hostNames: 'Aanya & Rohan',
  brideParents: 'Mr. & Mrs. Vikram Perera',
  groomParents: 'Mr. & Mrs. Sanjay Fernando',
  bridePortrait: '/templates/noor-e-nikah/03_bride_portrait.jpg',
  groomPortrait: '/templates/noor-e-nikah/04_groom_portrait.jpg',
  storyImage: '/templates/noor-e-nikah/01_bride_and_groom_hero.jpg',
  coverImage: '/templates/noor-e-nikah/05_nikah_venue_stage.jpg',
  gallery: [
    '/templates/noor-e-nikah/01_bride_and_groom_hero.jpg',
    '/templates/noor-e-nikah/02_golden_invitation_envelope.jpg',
    '/templates/noor-e-nikah/05_nikah_venue_stage.jpg',
    '/templates/noor-e-nikah/06_rings_roses_lantern_details.jpg',
  ],
  musicStyle: 'piano-harp',
  hashtag: '#AanyaAndRohan2027',
  message: 'Two hearts, one timeless promise. With the blessings of our families, we invite you to celebrate the beginning of our forever under a canopy of starlight and sakura.',
  story: 'What began as a rainy evening conversation over coffee and sketchbooks grew into five unforgettable years of shared adventures, midnight drives, and quiet Sunday mornings.',
  milestones: [
    { time: 'October 2022', title: 'First Rainy Coffee', description: 'Two umbrellas, one tiny café table, and three hours that felt like five minutes.' },
    { time: 'May 2024', title: 'Kyoto Under Sakura', description: 'Wandering lantern-lit streets beneath cherry blossoms when we knew this was forever.' },
    { time: 'December 2026', title: 'The Proposal', description: 'Under a canopy of fairy lights by the water, a ring and a tearful yes.' },
  ],
  eventDate: '2027-08-14T11:30:00.000Z',
  rsvpDeadline: '2027-07-20T18:29:00.000Z',
  venue: 'Shangri-La Glass Conservatory',
  venueAddress: '1 Galle Face, Colombo 02, Sri Lanka',
  events: [
    { title: 'Welcome High Tea & Portraits', time: 'Fri 13 Aug 2027 · 4:30 PM – 7:00 PM', subtitle: 'Garden Pavilion — 1 Galle Face, Colombo', description: 'An intimate twilight gathering with acoustic strings and custom anime portrait keepsakes.' },
    { title: 'The Wedding Ceremony', time: 'Sat 14 Aug 2027 · 5:00 PM – 6:30 PM', subtitle: 'Shangri-La Glass Conservatory — Colombo 02', description: 'Vows exchanged beneath the crystal arch as golden hour settles over the skyline.' },
    { title: 'Starlight Banquet & Waltz', time: 'Sat 14 Aug 2027 · 7:30 PM – 11:30 PM', subtitle: 'Grand Crystal Ballroom — Colombo 02', description: 'Candlelit five-course dining, champagne toasts, and dancing under the chandelier.' },
  ],
  dressCode: 'Black Tie · Champagne, Plum & Ivory',
  dressCodeNote: 'Evening gowns, tuxedos, or formal traditional attire in champagne, deep plum, dusty rose, or ivory tones.',
  etiquette: 'Please arrive 25 minutes prior to the ceremony.',
  foodNote: 'Curated five-course dinner with vegetarian, vegan and halal options.',
  faqs: [
    { title: 'How do the anime portraits work?', description: 'Upload any real photo in the editor and Auto-Anime converts it into a custom illustrated portrait for your invitation.' },
    { title: 'Is there valet parking?', description: 'Yes, complimentary valet parking is available at the main entrance from 4:00 PM onwards.' },
  ],
  closingMessage: 'Your presence is the greatest gift we could ever ask for. We cannot wait to celebrate with you.',
};

export function createEternalVowsTemplate(weddingCategory: { id: string; slug: string; name: string }) {
  const summary = {
    id: ETERNAL_VOWS_ID,
    name: 'Eternal Vows',
    slug: 'eternal-vows',
    description: 'Interactive Three.js crystal & gold-ring pavilion, GSAP scroll choreography, Lenis smooth scroll, Lottie wax-seal envelope, tsParticles sakura petals, and automatic anime-style couple portraits.',
    style: 'Realistic 3D & Anime Portrait Wedding',
    thumbnailUrl: null,
    theme: THEME,
    category: weddingCategory,
    sectionCount: SECTIONS.length,
    price: 1499,
    currency: 'LKR',
  };

  const preview = {
    mode: 'template',
    slug: null,
    template: { id: ETERNAL_VOWS_ID, name: summary.name, style: summary.style, category: weddingCategory },
    theme: THEME,
    sections: SECTIONS,
    fields: FIELDS.map((f) => ({ key: f.key, label: f.label, type: f.type })),
    values: SAMPLE_VALUES,
    rsvp: {
      allowOpenRsvp: true,
      collectAttendingCount: true,
      collectDietary: true,
      collectMessage: true,
      allowUpdates: true,
      maxPartySize: 10,
      open: true,
      reason: null,
      deadline: SAMPLE_VALUES.rsvpDeadline,
    },
    guest: null,
    guestToken: null,
  };

  const detail = {
    ...summary,
    customization: { colors: true, fonts: false, sections: true },
    // same shape the real API returns (templates.service → editableFields)
    editableFields: FIELDS.map((f) => ({ key: f.key, label: f.label, type: f.type, groupName: f.groupName ?? null, isRequired: f.isRequired ?? false })),
    sections: SECTIONS,
    fields: FIELDS,
    preview,
  };

  return { summary, detail, preview };
}
