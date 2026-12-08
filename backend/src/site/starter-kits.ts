/**
 * Starter structures for each of the five system categories.
 * Used by the seed and by "New template → start from category kit" in the builder,
 * so every new template begins as a complete website rather than a blank page.
 * Admins can then add / remove / reorder sections and fields freely.
 */
import type { FieldType, SectionType } from './site.constants';

export interface KitSection {
  type: SectionType;
  title?: string | null;
  subtitle?: string | null;
  body?: string | null;
  isEnabled?: boolean;
  customerCanHide?: boolean;
  config?: Record<string, unknown>;
  style?: Record<string, unknown>;
}

export interface KitField {
  key: string;
  label: string;
  type: FieldType;
  groupName?: string;
  helpText?: string;
  placeholder?: string;
  isRequired?: boolean;
  isEditable?: boolean;
  isVisible?: boolean;
  defaultValue?: unknown;
  validation?: Record<string, number>;
  options?: string[];
}

export interface StarterKit {
  sections: KitSection[];
  fields: KitField[];
  sample: Record<string, unknown>;
}

const f = (key: string, label: string, type: FieldType, groupName: string, extra: Partial<KitField> = {}): KitField => ({ key, label, type, groupName, ...extra });

const LOGISTICS: KitField[] = [
  f('eventDate', 'Date & start time', 'DATETIME', 'When & where', { isRequired: true }),
  f('endDate', 'End time', 'DATETIME', 'When & where'),
  f('venue', 'Venue name', 'TEXT', 'When & where', { isRequired: true, placeholder: 'Grand Palace Ballroom' }),
  f('venueAddress', 'Venue address', 'TEXTAREA', 'When & where', { placeholder: '12 Lake Road, Colombo' }),
  f('mapUrl', 'Google Maps link', 'URL', 'When & where', { helpText: 'Paste the “Share” link from Google Maps' }),
  f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),
];

const MEDIA: KitField[] = [
  f('coverImage', 'Main photo', 'IMAGE', 'Photos', { helpText: 'Shown in the hero section' }),
  f('gallery', 'Photo gallery', 'GALLERY', 'Photos', { validation: { max: 24 } }),
];

const SCHEDULE_FIELD = (label = 'Schedule') =>
  f('schedule', label, 'LIST', 'Programme', { helpText: 'Each item: time, title and a short description' });

const DRESS = [
  f('dressCode', 'Dress code', 'TEXT', 'Extras', { placeholder: 'Formal · Pastels' }),
  f('dressCodeNote', 'Dress code note', 'TEXTAREA', 'Extras', { validation: { maxLength: 400 } }),
];

const CONTACT = [
  f('contactName', 'Contact person', 'TEXT', 'Contact'),
  f('contactPhone', 'Contact phone', 'PHONE', 'Contact'),
  f('contactEmail', 'Contact email', 'EMAIL', 'Contact'),
];

const sec = (type: SectionType, extra: Partial<KitSection> = {}): KitSection => ({ type, isEnabled: true, customerCanHide: false, ...extra });

// ============================================================== wedding

const WEDDING: StarterKit = {
  fields: [
    f('brideName', 'Bride’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Ayesha', validation: { maxLength: 60 } }),
    f('groomName', 'Groom’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Imran', validation: { maxLength: 60 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Couple', { defaultValue: 'Together with their families, we joyfully invite you to celebrate our wedding.', validation: { maxLength: 600 } }),
    f('story', 'Our story', 'TEXTAREA', 'Couple', { validation: { maxLength: 1500 } }),
    f('storyImage', 'Story photo', 'IMAGE', 'Photos'),
    ...LOGISTICS,
    ...MEDIA,
    SCHEDULE_FIELD('Wedding timeline'),
    ...DRESS,
    f('giftInfo', 'Gift note', 'TEXTAREA', 'Extras', { validation: { maxLength: 500 } }),
    ...CONTACT,
    f('hashtag', 'Wedding hashtag', 'TEXT', 'Extras', { placeholder: '#AyeshaWedsImran', validation: { maxLength: 40 } }),
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'Tap to open your invitation' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', subtitle: 'are getting married', config: { showDate: true } }),
    sec('COUNTDOWN', { title: 'Counting down to forever' }),
    sec('INTRO', { title: 'You are invited' }),
    sec('STORY', { title: 'Our story', subtitle: 'How it all began', customerCanHide: true }),
    sec('EVENT_DETAILS', { title: 'The celebration' }),
    sec('SCHEDULE', { title: 'Wedding timeline', customerCanHide: true }),
    sec('GALLERY', { title: 'Moments', customerCanHide: true }),
    sec('LOCATION', { title: 'Getting there', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'Dress code', customerCanHide: true }),
    sec('RSVP', { title: 'Will you join us?', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('GIFTS', { title: 'Gifts', customerCanHide: true, isEnabled: false }),
    sec('CONTACT', { title: 'Questions?', customerCanHide: true }),
    sec('FOOTER', { body: 'With love, {{brideName}} & {{groomName}} {{hashtag}}' }),
  ],
  sample: {
    brideName: 'Ayesha', groomName: 'Imran', title: 'Ayesha & Imran’s Wedding', hostNames: 'Ayesha & Imran',
    venue: 'Grand Palace', venueAddress: '42 Galle Road, Colombo 03', dressCode: 'Formal · Pastels',
    dressCodeNote: 'Soft pastel tones are warmly encouraged.',
    story: 'We met on a rainy afternoon in a crowded bookshop, both reaching for the same book. Seven years, two cities and one very nervous proposal later, we are ready to say “I do”.',
    schedule: [
      { time: '4:00 PM', title: 'Ceremony', description: 'Exchange of vows in the garden pavilion' },
      { time: '5:30 PM', title: 'Cocktails', description: 'Drinks and canapés on the terrace' },
      { time: '7:00 PM', title: 'Reception', description: 'Dinner, speeches and dancing' },
    ],
    giftInfo: 'Your presence is our present. If you would like to give a gift, a wishing well will be at the reception.',
    contactName: 'Nadia (sister of the bride)', contactPhone: '+94 77 123 4567', hashtag: '#AyeshaWedsImran',
  },
};

// ============================================================== birthday

const BIRTHDAY: StarterKit = {
  fields: [
    f('celebrantName', 'Birthday person', 'TEXT', 'Celebrant', { isRequired: true, placeholder: 'Sam', validation: { maxLength: 60 } }),
    f('age', 'Turning (age)', 'NUMBER', 'Celebrant', { validation: { min: 1, max: 120 } }),
    f('partyTheme', 'Party theme', 'TEXT', 'Celebrant', { placeholder: 'Under the sea', validation: { maxLength: 60 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Celebrant', { defaultValue: 'Come celebrate with cake, games and lots of fun!', validation: { maxLength: 600 } }),
    ...LOGISTICS,
    ...MEDIA,
    SCHEDULE_FIELD('Party schedule'),
    ...DRESS,
    f('giftInfo', 'Gift information', 'TEXTAREA', 'Extras', { validation: { maxLength: 500 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{celebrantName}}’s party', subtitle: 'Tap to open' }),
    sec('HERO', { title: '{{celebrantName}}', subtitle: 'is turning {{age}}!', config: { showDate: true } }),
    sec('COUNTDOWN', { title: 'Party starts in' }),
    sec('INTRO', { title: 'You’re invited!' }),
    sec('EVENT_DETAILS', { title: 'Party details' }),
    sec('SCHEDULE', { title: 'Party plan', customerCanHide: true }),
    sec('GALLERY', { title: 'Photo wall', customerCanHide: true }),
    sec('LOCATION', { title: 'Where to find us', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'What to wear', customerCanHide: true }),
    sec('GIFTS', { title: 'Gifts', customerCanHide: true }),
    sec('RSVP', { title: 'Can you make it?', subtitle: 'Let us know by {{rsvpDeadline}}' }),
    sec('FOOTER', { body: 'See you at the party! 🎉' }),
  ],
  sample: {
    celebrantName: 'Sam', age: 21, partyTheme: 'Neon nights', title: 'Sam’s 21st Birthday', hostNames: 'Sam',
    venue: 'Skyline Rooftop Lounge', venueAddress: '88 Marine Drive, Colombo', dressCode: 'Glow-in-the-dark chic',
    schedule: [
      { time: '7:00 PM', title: 'Doors open', description: 'Welcome drinks and photo booth' },
      { time: '8:30 PM', title: 'Cake & toast', description: 'Sing loud!' },
      { time: '9:00 PM', title: 'DJ set', description: 'Dance till late' },
    ],
    giftInfo: 'No gifts needed, just bring your best dance moves!',
    contactName: 'Alex', contactPhone: '+94 71 555 0101',
  },
};

// ============================================================== engagement

const ENGAGEMENT: StarterKit = {
  fields: [
    f('partnerOne', 'Partner one', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Nila', validation: { maxLength: 60 } }),
    f('partnerTwo', 'Partner two', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Arjun', validation: { maxLength: 60 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Couple', { defaultValue: 'We said yes! Please join us as we celebrate our engagement.', validation: { maxLength: 600 } }),
    f('story', 'The proposal story', 'TEXTAREA', 'Couple', { validation: { maxLength: 1500 } }),
    f('storyImage', 'Story photo', 'IMAGE', 'Photos'),
    ...LOGISTICS,
    ...MEDIA,
    SCHEDULE_FIELD('Event timeline'),
    ...DRESS,
  ],
  sections: [
    sec('OPENING', { title: '{{partnerOne}} & {{partnerTwo}}', subtitle: 'Open with love' }),
    sec('HERO', { title: '{{partnerOne}} & {{partnerTwo}}', subtitle: 'are engaged', config: { showDate: true } }),
    sec('INTRO', { title: 'Join our celebration' }),
    sec('STORY', { title: 'How we got here', customerCanHide: true }),
    sec('COUNTDOWN', { title: 'Until we celebrate' }),
    sec('EVENT_DETAILS', { title: 'Ceremony details' }),
    sec('SCHEDULE', { title: 'Timeline', customerCanHide: true }),
    sec('GALLERY', { title: 'Us', customerCanHide: true }),
    sec('LOCATION', { title: 'Venue', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'Dress code', customerCanHide: true, isEnabled: false }),
    sec('RSVP', { title: 'Will you celebrate with us?', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('FOOTER', { body: 'With love, {{partnerOne}} & {{partnerTwo}}' }),
  ],
  sample: {
    partnerOne: 'Nila', partnerTwo: 'Arjun', title: 'Nila & Arjun’s Engagement', hostNames: 'Nila & Arjun',
    venue: 'Ocean Hall', venueAddress: '7 Beach Road, Negombo',
    story: 'Arjun hid the ring in a seashell on the beach where we had our very first date. Nila almost threw it back into the sea.',
    schedule: [
      { time: '6:00 PM', title: 'Ring ceremony', description: 'Blessings from both families' },
      { time: '7:00 PM', title: 'Dinner', description: 'Seaside buffet' },
    ],
  },
};

// ============================================================== anniversary

const ANNIVERSARY: StarterKit = {
  fields: [
    f('partnerOne', 'Partner one', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Ruwan', validation: { maxLength: 60 } }),
    f('partnerTwo', 'Partner two', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Malini', validation: { maxLength: 60 } }),
    f('years', 'Years together', 'NUMBER', 'Couple', { isRequired: true, validation: { min: 1, max: 99 } }),
    f('message', 'Celebration message', 'TEXTAREA', 'Couple', { defaultValue: 'Please join us as we celebrate a lifetime of love, laughter and family.', validation: { maxLength: 600 } }),
    f('story', 'Memories', 'TEXTAREA', 'Couple', { validation: { maxLength: 1500 } }),
    f('storyImage', 'Then & now photo', 'IMAGE', 'Photos'),
    ...LOGISTICS,
    ...MEDIA,
    SCHEDULE_FIELD('Celebration schedule'),
    ...DRESS,
  ],
  sections: [
    sec('OPENING', { title: '{{years}} years', subtitle: 'Open the celebration' }),
    sec('HERO', { title: '{{partnerOne}} & {{partnerTwo}}', subtitle: '{{years}} years of love', config: { showDate: true } }),
    sec('INTRO', { title: 'A celebration of us' }),
    sec('STORY', { title: 'Memories', customerCanHide: true }),
    sec('GALLERY', { title: 'Through the years', customerCanHide: true }),
    sec('EVENT_DETAILS', { title: 'Celebration details' }),
    sec('SCHEDULE', { title: 'The evening', customerCanHide: true }),
    sec('LOCATION', { title: 'Venue', config: { showMap: true } }),
    sec('RSVP', { title: 'Please celebrate with us', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('FOOTER', { body: 'With gratitude, {{partnerOne}} & {{partnerTwo}}' }),
  ],
  sample: {
    partnerOne: 'Ruwan', partnerTwo: 'Malini', years: 25, title: 'Ruwan & Malini’s Silver Jubilee', hostNames: 'Ruwan & Malini',
    venue: 'The Heritage Hotel', venueAddress: '21 Temple Street, Kandy', dressCode: 'Smart elegant · a touch of silver',
    story: 'Twenty-five years, three children, two dogs and countless cups of tea on the veranda. Thank you for being part of our story.',
    schedule: [
      { time: '6:30 PM', title: 'Welcome', description: 'Drinks in the courtyard' },
      { time: '7:30 PM', title: 'Renewal of vows', description: 'A short, heartfelt ceremony' },
      { time: '8:00 PM', title: 'Dinner & music', description: 'Live band' },
    ],
  },
};

// ============================================================== corporate

const CORPORATE: StarterKit = {
  fields: [
    f('companyName', 'Company name', 'TEXT', 'Organisation', { isRequired: true, placeholder: 'Acme Holdings', validation: { maxLength: 80 } }),
    f('companyLogo', 'Company logo', 'IMAGE', 'Organisation'),
    f('title', 'Event title', 'TEXT', 'Organisation', { isRequired: true, placeholder: 'Annual Leadership Summit 2027' }),
    f('message', 'Event introduction', 'TEXTAREA', 'Organisation', { defaultValue: 'Join industry leaders for a day of ideas, conversations and connections.', validation: { maxLength: 800 } }),
    ...LOGISTICS,
    f('coverImage', 'Hero image', 'IMAGE', 'Media'),
    SCHEDULE_FIELD('Agenda'),
    f('speakers', 'Speakers', 'LIST', 'Programme', { helpText: 'Each item: name (title), role (subtitle), bio, photo' }),
    f('dressCode', 'Dress code', 'SELECT', 'Extras', { options: ['Business formal', 'Business casual', 'Black tie', 'Smart casual'], defaultValue: 'Business formal' }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{companyName}}', subtitle: 'presents' }),
    sec('HERO', { title: '{{title}}', subtitle: '{{companyName}} invites you', config: { showDate: true, showLogo: true } }),
    sec('INTRO', { title: 'About the event' }),
    sec('COUNTDOWN', { title: 'Event begins in' }),
    sec('EVENT_DETAILS', { title: 'Event information' }),
    sec('SCHEDULE', { title: 'Agenda' }),
    sec('SPEAKERS', { title: 'Speakers', customerCanHide: true }),
    sec('LOCATION', { title: 'Venue & directions', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'Dress code', customerCanHide: true }),
    sec('RSVP', { title: 'Register your attendance', subtitle: 'Registration closes {{rsvpDeadline}}' }),
    sec('CONTACT', { title: 'Event contact' }),
    sec('FOOTER', { body: '© {{companyName}}' }),
  ],
  sample: {
    companyName: 'Northwind Group', title: 'Leadership Summit 2027', hostNames: 'Northwind Group',
    venue: 'Cinnamon Grand Ballroom', venueAddress: '77 Galle Road, Colombo 03',
    schedule: [
      { time: '9:00 AM', title: 'Registration & coffee' },
      { time: '9:30 AM', title: 'Opening keynote', description: 'The next decade of growth' },
      { time: '11:00 AM', title: 'Panel: Building resilient teams' },
      { time: '1:00 PM', title: 'Networking lunch' },
      { time: '2:30 PM', title: 'Breakout workshops' },
    ],
    speakers: [
      { title: 'Dr. Priya Nathan', subtitle: 'CEO, Northwind Group', description: 'Two decades leading transformation across South Asia.' },
      { title: 'Marcus Lee', subtitle: 'Head of Innovation, Lumen Labs', description: 'Builder of products used by millions.' },
      { title: 'Sara Perera', subtitle: 'Partner, Horizon Ventures' },
    ],
    contactName: 'Events Team', contactEmail: 'events@northwind.example', contactPhone: '+94 11 234 5678',
  },
};

const CORPORATE_ELEGANCE: StarterKit = {
  fields: [
    f('companyName', 'Company name', 'TEXT', 'Organisation', { isRequired: true, placeholder: 'Meridian Group', validation: { maxLength: 80 } }),
    f('companyLogo', 'Company logo', 'IMAGE', 'Organisation'),
    f('companyIntroduction', 'Company introduction', 'TEXTAREA', 'Organisation', { validation: { maxLength: 1200 } }),
    f('title', 'Event title', 'TEXT', 'Event', { isRequired: true, placeholder: 'Corporate Innovation Forum 2027' }),
    f('eventCategory', 'Event category badge', 'TEXT', 'Event', { defaultValue: 'LEADERSHIP FORUM', placeholder: 'Conference, Product Launch…', validation: { maxLength: 40 } }),
    f('message', 'Event description', 'TEXTAREA', 'Event', { defaultValue: 'An evening of bold ideas, meaningful conversations and the people shaping what comes next.', validation: { maxLength: 1200 } }),
    f('objectives', 'Event objectives', 'TEXTAREA', 'Event', { validation: { maxLength: 800 } }),
    f('highlights', 'Event highlights', 'LIST', 'Event', { helpText: 'Add each highlight as an item title with an optional description.' }),
    ...LOGISTICS,
    f('parkingInfo', 'Parking information', 'TEXTAREA', 'When & where', { validation: { maxLength: 500 } }),
    f('venueImage', 'Venue image', 'IMAGE', 'Photos'),
    f('coverImage', 'Hero image', 'IMAGE', 'Photos'),
    f('gallery', 'Event gallery', 'GALLERY', 'Photos', { validation: { max: 24 } }),
    SCHEDULE_FIELD('Event agenda'),
    f('speakers', 'Speakers and special guests', 'LIST', 'Programme', { helpText: 'Add a name, role, biography, portrait and optional HTTPS profile link.' }),
    f('sponsors', 'Sponsors and partners', 'LIST', 'Partners', { helpText: 'Add sponsor name, level, description, logo and optional HTTPS website.' }),
    f('dressCode', 'Dress code', 'SELECT', 'Guest information', { options: ['Business formal', 'Business casual', 'Black tie', 'Smart casual'], defaultValue: 'Business formal' }),
    f('dressCodeNote', 'Dress code note', 'TEXTAREA', 'Guest information', { validation: { maxLength: 400 } }),
    ...CONTACT,
    f('socialLinks', 'Company social links', 'LIST', 'Contact', { helpText: 'Use the item title for the platform and the optional link for its HTTPS profile URL.' }),
  ],
  sections: [
    sec('OPENING', { title: '{{companyName}}', subtitle: 'INVITES YOU' }),
    sec('HERO', { title: '{{title}}', subtitle: '{{companyName}} presents', config: { showDate: true, showLogo: true, categoryLabel: '{{eventCategory}}' } }),
    sec('COUNTDOWN', { title: 'The event begins in' }),
    sec('INTRO', { title: 'Ideas move us forward', subtitle: 'ABOUT THE EVENT' }),
    sec('EVENT_DETAILS', { title: 'Event at a glance' }),
    sec('SCHEDULE', { title: 'The agenda', subtitle: 'A day designed for discovery' }),
    sec('SPEAKERS', { title: 'The people shaping tomorrow', subtitle: 'SPEAKERS & SPECIAL GUESTS', customerCanHide: true }),
    sec('GALLERY', { title: 'Inside the experience', subtitle: 'EVENT GALLERY', customerCanHide: true }),
    sec('SPONSORS', { title: 'Made possible together', subtitle: 'OUR SPONSORS & PARTNERS', customerCanHide: true }),
    sec('LOCATION', { title: 'Meet us there', subtitle: 'VENUE & DIRECTIONS', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'What to wear', customerCanHide: true }),
    sec('RSVP', { title: 'Reserve your place', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('CONTACT', { title: 'Questions? We are here to help' }),
    sec('FOOTER', { body: '© {{companyName}} · Presented with care by InviteAura' }),
  ],
  sample: {
    companyName: 'Meridian Group', title: 'Corporate Innovation Forum 2027', eventCategory: 'LEADERSHIP FORUM', hostNames: 'Meridian Group',
    message: 'An evening of bold ideas, meaningful conversations and the people shaping what comes next.',
    companyIntroduction: 'Meridian Group brings people and perspectives together to create lasting progress across the region.',
    objectives: 'Connect leaders across industries, share practical approaches to innovation and build partnerships for the future.',
    eventDate: '2027-06-10T03:30:00.000Z', endDate: '2027-06-10T11:30:00.000Z', rsvpDeadline: '2027-05-27T18:29:00.000Z',
    venue: 'The Grand Meridian', venueAddress: '25 Galle Face Centre Road, Colombo 02', mapUrl: '', parkingInfo: 'Guest parking is available in the adjacent car park. Please show your event confirmation at the entrance.',
    schedule: [
      { time: '09:00–09:30 AM', title: 'Guest registration', description: 'Welcome coffee and delegate check-in.' },
      { time: '09:30–10:00 AM', title: 'Opening ceremony', description: 'Welcome and opening remarks.' },
      { time: '10:00–10:30 AM', title: 'Welcome address', subtitle: 'Meridian Group leadership', description: 'A perspective on the opportunities ahead.' },
      { time: '10:30–11:30 AM', title: 'Keynote session', subtitle: 'Featured speaker', description: 'Ideas and practical insights for tomorrow.' },
      { time: '11:30 AM–12:00 PM', title: 'Networking break', description: 'Connect with fellow guests.' },
      { time: '12:00–01:00 PM', title: 'Main conference', description: 'Perspectives from across the industry.' },
      { time: '01:00–02:00 PM', title: 'Networking lunch', description: 'Lunch and conversation.' },
      { time: '02:00–04:00 PM', title: 'Panel discussion', description: 'A collaborative look at emerging opportunities.' },
      { time: '04:00 PM', title: 'Closing ceremony', description: 'Closing remarks and next steps.' },
    ],
    speakers: [
      { title: 'Featured Speaker', subtitle: 'Innovation & strategy', description: 'A guest perspective on turning new ideas into practical progress.' },
      { title: 'Industry Leader', subtitle: 'Business transformation', description: 'Insights from leaders building resilient, future-ready teams.' },
      { title: 'Forum Host', subtitle: 'Meridian Group', description: 'Opening remarks and a welcome to all forum delegates.' },
    ],
    highlights: [
      { title: 'Fresh perspectives', description: 'Hear ideas from across industries.' },
      { title: 'Useful conversations', description: 'Meet peers and future collaborators.' },
      { title: 'A clear next step', description: 'Leave with practical ways to move forward.' },
    ],
    gallery: [],
    sponsors: [
      { title: 'Northstar Partners', subtitle: 'PLATINUM PARTNER', description: 'Supporting a future built through collaboration.' },
      { title: 'Meridian Bank', subtitle: 'GOLD PARTNER', description: 'Proud to support this year’s forum.' },
      { title: 'Lumina Group', subtitle: 'EVENT PARTNER', description: 'Bringing leaders together.' },
    ],
    dressCode: 'Business formal', dressCodeNote: 'We look forward to welcoming you. Please bring your event confirmation for check-in.',
    contactName: 'Meridian Events Team', contactEmail: 'events@example.com', contactPhone: '+94 11 555 0100', socialLinks: [],
  },
};

// ============================================================== nikah (design: preset 'nikah')

/**
 * Islamic wedding website (emerald & gold, mihrab arch hero, Quran verse, multi-event
 * Mehndi / Nikah / Walima cards). Rendered by the dedicated Nikah design
 * (frontend/src/site/nikah) whenever the template theme uses preset 'nikah'.
 */
const NIKAH: StarterKit = {
  fields: [
    f('brideName', 'Bride’s first name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Aysha', validation: { maxLength: 40 } }),
    f('groomName', 'Groom’s first name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Imran', validation: { maxLength: 40 } }),
    f('brideFullName', 'Bride’s full name', 'TEXT', 'Couple', { placeholder: 'Fathima Aysha Rifka', validation: { maxLength: 100 } }),
    f('brideParents', 'Bride’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. Mohamed Rizwan & Mrs. Fathima Shamila', validation: { maxLength: 150 } }),
    f('brideAbout', 'About the bride', 'TEXTAREA', 'Couple', { validation: { maxLength: 400 } }),
    f('groomFullName', 'Groom’s full name', 'TEXT', 'Couple', { placeholder: 'Mohamed Imran Hashim', validation: { maxLength: 100 } }),
    f('groomParents', 'Groom’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. Abdul Hashim & Mrs. Sithy Naseema', validation: { maxLength: 150 } }),
    f('groomAbout', 'About the groom', 'TEXTAREA', 'Couple', { validation: { maxLength: 400 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Couple', {
      defaultValue: 'With the blessings of Allah (SWT), together with our families, we joyfully invite you to share in the celebration of our Nikah and Walima. Your presence and duas would be the greatest gift to us.',
      validation: { maxLength: 600 },
    }),
    f('story', 'Our story', 'TEXTAREA', 'Couple', { validation: { maxLength: 1500 } }),
    f('hashtag', 'Wedding hashtag', 'TEXT', 'Couple', { placeholder: '#AyshaWedsImran', validation: { maxLength: 40 } }),
    f('verseArabic', 'Quran verse (Arabic)', 'TEXTAREA', 'Verse', {
      defaultValue: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
      validation: { maxLength: 600 },
    }),
    f('verseText', 'Verse meaning (English)', 'TEXTAREA', 'Verse', {
      defaultValue: 'And among His signs is that He created for you spouses from among yourselves so that you may find peace with them, and He placed between you affection and mercy.',
      validation: { maxLength: 600 },
    }),
    f('verseRef', 'Verse reference', 'TEXT', 'Verse', { defaultValue: 'Surah Ar-Rum 30:21', validation: { maxLength: 80 } }),
    f('eventDate', 'Main date (Nikah)', 'DATETIME', 'When & where', { isRequired: true, helpText: 'Used for the countdown and the date under your names' }),
    f('venue', 'Main venue', 'TEXT', 'When & where', { isRequired: true, placeholder: 'Al-Noor Jumma Masjid' }),
    f('venueAddress', 'Main venue address', 'TEXTAREA', 'When & where', { placeholder: 'Galle Road, Wellawatte, Colombo 06' }),
    f('mapUrl', 'Google Maps link', 'URL', 'When & where'),
    f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),
    f('events', 'Wedding events', 'LIST', 'Programme', {
      helpText: 'Time: “Sun 14 Feb 2027 · 10:00 AM – 11:30 AM”. Subtitle: “Venue — address”. Description lines starting Dress:, Seating: or Prayer: get icons.',
      validation: { max: 8 },
    }),
    f('dressCode', 'Dress code', 'TEXT', 'Good to know', { placeholder: 'Modest attire, please' }),
    f('etiquette', 'Etiquette', 'TEXTAREA', 'Good to know', { validation: { maxLength: 500 } }),
    f('foodNote', 'Food note', 'TEXT', 'Good to know', { defaultValue: 'All food served at every event is 100% halal.' }),
    f('gallery', 'Photo gallery', 'GALLERY', 'Photos', { validation: { max: 24 }, helpText: 'Leave empty to show “coming soon” arches' }),
    f('faqs', 'Questions & answers', 'LIST', 'Extras', { helpText: 'Title: the question. Description: the answer.', validation: { max: 12 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'You are invited' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', subtitle: 'Together with their families' }),
    sec('INTRO', { title: 'Quran verse', customerCanHide: true }),
    sec('STORY', { title: 'The bride & groom' }),
    sec('SCHEDULE', { title: 'Wedding events' }),
    sec('DRESS_CODE', { title: 'Good to know', customerCanHide: true }),
    sec('GALLERY', { title: 'Gallery', customerCanHide: true }),
    sec('RSVP', { title: 'Kindly RSVP' }),
    sec('FAQ', { title: 'Questions & answers', customerCanHide: true }),
    sec('FOOTER', { title: 'Questions? Contact the family' }),
  ],
  sample: {
    brideName: 'Aysha', groomName: 'Imran', title: 'Aysha & Imran’s Nikah', hostNames: 'Aysha & Imran',
    brideFullName: 'Fathima Aysha Rifka', brideParents: 'Mr. Mohamed Rizwan & Mrs. Fathima Shamila',
    brideAbout: 'A teacher with a love for calligraphy, books and long evening walks by the sea.',
    groomFullName: 'Mohamed Imran Hashim', groomParents: 'Mr. Abdul Hashim & Mrs. Sithy Naseema',
    groomAbout: 'A software engineer who enjoys cricket, travelling and his mother’s biryani.',
    story: 'Our families have known each other for many years. After istikhara and the blessing of our parents, a proposal became a promise, and in shā’ Allāh that promise becomes a marriage. We are grateful to Allah for bringing us together and to our families for their love and guidance at every step.',
    hashtag: '#AyshaWedsImran',
    eventDate: '2027-02-14T04:30:00.000Z', rsvpDeadline: '2027-01-31T18:29:00.000Z',
    venue: 'Al-Noor Jumma Masjid', venueAddress: 'Galle Road, Wellawatte, Colombo 06',
    events: [
      { title: 'Mehndi Evening', time: 'Fri 12 Feb 2027 · 6:30 PM – 9:30 PM', subtitle: 'Bride’s Residence — 24/3, Jayasinghe Mawatha, Dehiwala',
        description: 'An intimate evening of henna, light refreshments and family time. Ladies only.\nDress: Shades of green and gold\nSeating: Family seating\nPrayer: Space for Maghrib and Isha prayer is available at the venue.' },
      { title: 'Nikah Ceremony', time: 'Sun 14 Feb 2027 · 10:00 AM – 11:30 AM', subtitle: 'Al-Noor Jumma Masjid — Galle Road, Wellawatte, Colombo 06',
        description: 'The marriage contract, khutbah and duas, led by the Moulavi, followed by tea for guests.\nDress: White or cream for brothers; modest attire for sisters\nSeating: Separate seating for brothers and sisters\nPrayer: Wudu facilities available. Sisters’ entrance on the side lane.' },
      { title: 'Walima Lunch', time: 'Sun 14 Feb 2027 · 1:00 PM – 4:00 PM', subtitle: 'Crescent Grand Banquet Hall — 45, Duplication Road, Colombo 03',
        description: 'A celebration lunch hosted by the groom’s family, with traditional Sri Lankan Muslim cuisine.\nDress: Modest formal\nSeating: Separate seating for brothers and sisters\nPrayer: Separate prayer rooms for Dhuhr and Asr. Jamaat for Dhuhr at 12:30 PM.' },
    ],
    dressCode: 'Modest attire, please. Pastel and earthy tones are warmly welcomed.',
    etiquette: 'Separate seating is arranged for brothers and sisters. Photography is not permitted in the sisters’ hall. Kindly keep phones on silent during the Nikah khutbah.',
    faqs: [
      { title: 'Are children welcome?', description: 'Yes, children are very welcome. Please include them in your RSVP so we can plan seating and food.' },
      { title: 'Is there parking at the venues?', description: 'Free parking is available at the banquet hall. Parking at the masjid is limited, so please arrive early or use a taxi.' },
      { title: 'Will the food be halal?', description: 'Yes, all food is 100% halal. Let us know any allergies or dietary needs in the RSVP form.' },
      { title: 'Can I take photos?', description: 'Photos are welcome in the brothers’ area and at the Mehndi with permission. Please do not take or share photos in the sisters’ hall.' },
      { title: 'What about gifts?', description: 'Your duas are the best gift. If you wish to give something, a card or envelope is kindly preferred over boxed gifts.' },
    ],
    contactName: 'Mr. Rizwan (bride’s father)', contactPhone: '+94 77 123 4567', contactEmail: 'family@ayshawedsimran.lk',
  },
};

// ============================================== Noor-e-Nikah (photo-led template)
// Keeps the starter-pack imagery replaceable through the existing photo fields.
// Religious wording is neutral and editable; no scripture is prefilled.
const NOOR_E_NIKAH: StarterKit = {
  fields: [
    f('brideName', 'Bride’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Hana', validation: { maxLength: 40 } }),
    f('groomName', 'Groom’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Zayd', validation: { maxLength: 40 } }),
    f('hostNames', 'Families hosting', 'TEXT', 'Couple', { placeholder: 'Together with their families' }),
    f('brideParents', 'Bride’s family', 'TEXT', 'Couple', { placeholder: 'The family of the bride', validation: { maxLength: 150 } }),
    f('groomParents', 'Groom’s family', 'TEXT', 'Couple', { placeholder: 'The family of the groom', validation: { maxLength: 150 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Invitation', { defaultValue: 'With gratitude to Allah and with our families by our side, we warmly invite you to join us for our Nikah and Walima. Your presence and good wishes mean a great deal to us.', validation: { maxLength: 700 } }),
    f('bismillahLine', 'Optional Bismillah or verified line', 'TEXT', 'Invitation', { helpText: 'Optional and blank by default. Enter only wording you have verified.' }),
    f('story', 'A note about the couple', 'TEXTAREA', 'Invitation', { defaultValue: 'With the blessing of our families, we are looking forward to beginning this new chapter together. We would be honoured to celebrate the occasion with the people who have supported us along the way.', validation: { maxLength: 1200 } }),
    f('storyMilestones', 'Our story timeline', 'LIST', 'Our story', { helpText: 'Each milestone can have a date or short time label, title and description.', validation: { max: 8 } }),
    f('storyImage', 'Couple or portrait photo', 'IMAGE', 'Photos', { helpText: 'Starter portrait is AI concept art. Replace it with your own photo.' }),
    f('eventDate', 'Nikah date & time', 'DATETIME', 'When & where', { isRequired: true }),
    f('endDate', 'Nikah end time', 'DATETIME', 'When & where'),
    f('venue', 'Nikah venue', 'TEXT', 'When & where', { isRequired: true, placeholder: 'Masjid or ceremony venue' }),
    f('venueAddress', 'Venue address', 'TEXTAREA', 'When & where'),
    f('mapUrl', 'Map link', 'URL', 'When & where', { helpText: 'Paste a Google Maps share link' }),
    f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),
    f('schedule', 'Celebration programme', 'LIST', 'Programme', { helpText: 'Add each event with a time, title, venue in subtitle and details. Includes Mehndi, Nikah and Walima examples.', validation: { max: 8 } }),
    f('coverImage', 'Main couple photo', 'IMAGE', 'Photos', { helpText: 'Shown in the invitation hero. Replace the AI-generated concept image before publishing.' }),
    f('venueImage', 'Venue photo', 'IMAGE', 'Photos', { helpText: 'Shown with the venue and directions. Replace the AI concept image with your venue photo.' }),
    f('gallery', 'Wedding photo gallery', 'GALLERY', 'Photos', { validation: { max: 24 }, helpText: 'Starter gallery images are generated concepts and can all be replaced or removed.' }),
    f('dressCode', 'Dress code', 'TEXT', 'Guest information', { placeholder: 'Modest formal attire' }),
    f('dressCodeNote', 'Dress code note', 'TEXTAREA', 'Guest information', { validation: { maxLength: 400 } }),
    f('etiquette', 'Guest and photography notes', 'TEXTAREA', 'Guest information', { validation: { maxLength: 600 } }),
    f('faqs', 'Guest questions', 'LIST', 'Guest information', { helpText: 'Each item: question as title and answer as description.', validation: { max: 12 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'A wedding invitation' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', subtitle: 'Together with their families' }),
    sec('INTRO', { title: 'With our families', subtitle: 'A warm invitation' }),
    sec('COUNTDOWN', { title: 'Until we celebrate together' }),
    sec('STORY', { title: 'Our story' }),
    sec('EVENT_DETAILS', { title: 'The Nikah' }),
    sec('SCHEDULE', { title: 'Wedding celebrations' }),
    sec('GALLERY', { title: 'A few keepsakes', customerCanHide: true }),
    sec('LOCATION', { title: 'Venue & directions', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'A few helpful notes', customerCanHide: true }),
    sec('RSVP', { title: 'Kindly reply', subtitle: 'Please let us know if you can join us' }),
    sec('FAQ', { title: 'Guest information', customerCanHide: true }),
    sec('CONTACT', { title: 'Questions? Contact our family' }),
    sec('FOOTER', { body: 'With warm wishes from our families.' }),
  ],
  sample: {
    brideName: 'Hana', groomName: 'Zayd', hostNames: 'Together with their families',
    brideParents: 'The family of Hana', groomParents: 'The family of Zayd',
    title: 'Hana & Zayd’s Nikah',
    message: 'With gratitude to Allah and with our families by our side, we warmly invite you to join us for our Nikah and Walima. Your presence and good wishes mean a great deal to us.',
    story: 'With the blessing of our families, we are looking forward to beginning this new chapter together. We would be honoured to celebrate the occasion with the people who have supported us along the way.',
    storyMilestones: [
      { time: '2024 · Colombo', title: 'Our families meet', description: 'A first meeting that brought two families together.' },
      { time: '2025 · With our families', title: 'A promise made', description: 'With the blessing of our parents, we began planning this celebration.' },
      { time: '14 February 2027', title: 'Our Nikah', description: 'The day we begin our next chapter together.' },
    ],
    eventDate: '2027-02-14T04:30:00.000Z', endDate: '2027-02-14T06:00:00.000Z', rsvpDeadline: '2027-01-31T18:29:00.000Z',
    venue: 'Crescent Hall at Cinnamon Lakeside', venueAddress: '115, Sir Chittampalam A. Gardiner Mawatha, Colombo 02', mapUrl: 'https://maps.google.com/?q=Cinnamon+Lakeside+Colombo',
    coverImage: '/templates/noor-e-nikah/01_bride_and_groom_hero.jpg',
    storyImage: '/templates/noor-e-nikah/03_bride_portrait.jpg',
    venueImage: '/templates/noor-e-nikah/05_nikah_venue_stage.jpg',
    gallery: ['/templates/noor-e-nikah/02_golden_invitation_envelope.jpg', '/templates/noor-e-nikah/04_groom_portrait.jpg', '/templates/noor-e-nikah/06_rings_roses_lantern_details.jpg'],
    schedule: [
      { time: 'Friday · 6:30 PM', title: 'Mehndi evening', subtitle: 'The bride’s family home · Dehiwala', description: 'An intimate family gathering with henna, refreshments and time together. Ladies only.' },
      { time: 'Sunday · 10:00 AM', title: 'Nikah ceremony', subtitle: 'Crescent Hall · Colombo 02', description: 'Guests are kindly asked to be seated by 9:45 AM. Separate seating and prayer facilities are available.' },
      { time: 'Sunday · 1:00 PM', title: 'Walima lunch', subtitle: 'Crescent Hall · Colombo 02', description: 'A family lunch following the ceremony. All food served at the venue is halal.' },
    ],
    dressCode: 'Modest formal attire', dressCodeNote: 'Jewel tones, soft neutrals and traditional attire are welcome.',
    etiquette: 'Please keep phones on silent during the ceremony. Kindly ask before taking or sharing photographs, and respect the family’s photography preferences.',
    faqs: [
      { title: 'Are children welcome?', description: 'Yes. Please include children in your RSVP so the family can plan seating.' },
      { title: 'Is parking available?', description: 'Guest parking is available at the venue. Please follow the event signs at the main entrance.' },
      { title: 'Can I take photographs?', description: 'Please ask the family before taking or sharing photos, and follow any photography guidance at the venue.' },
    ],
    contactName: 'Hana & Zayd’s Families', contactPhone: '+94 77 555 0182', contactEmail: 'family@example.com',
  },
};

// ===================================================== seaside promise (design: preset 'seaside-promise')

/**
 * Luxury 3D beach wedding (ocean, sunset, floral arch, envelope opening). Rendered by the
 * dedicated design in frontend/src/site/seaside-promise when the theme preset is
 * 'seaside-promise'. Field keys are a superset of the wedding kit, so content carries over.
 */
const SEASIDE_PROMISE: StarterKit = {
  fields: [
    f('brideName', 'Bride’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Ayesha', validation: { maxLength: 40 } }),
    f('groomName', 'Groom’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Imran', validation: { maxLength: 40 } }),
    f('brideParents', 'Bride’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. & Mrs. Rizwan Hassan', validation: { maxLength: 150 } }),
    f('groomParents', 'Groom’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. & Mrs. Abdul Hashim', validation: { maxLength: 150 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Couple', {
      defaultValue: 'With joyful hearts, we invite you to witness our promise as the sun sets over the ocean, and to celebrate the beginning of our forever together.',
      validation: { maxLength: 600 },
    }),
    f('familyMessage', 'Family message', 'TEXTAREA', 'Couple', {
      defaultValue: 'Together with our families, who have filled our lives with love and blessings, we would be honoured by your presence.',
      validation: { maxLength: 400 },
    }),
    f('hashtag', 'Wedding hashtag', 'TEXT', 'Couple', { placeholder: '#SeasidePromise', validation: { maxLength: 40 } }),
    f('story', 'How we met', 'TEXTAREA', 'Our story', { validation: { maxLength: 1500 } }),
    f('storyImage', 'Couple photo', 'IMAGE', 'Our story'),
    f('milestones', 'Milestones', 'LIST', 'Our story', { helpText: 'Time: when (e.g. June 2019). Title, a short description and an optional photo.', validation: { max: 8 } }),
    f('eventDate', 'Wedding date & time', 'DATETIME', 'When & where', { isRequired: true, helpText: 'Drives the countdown' }),
    f('endDate', 'End time', 'DATETIME', 'When & where'),
    f('venue', 'Venue name', 'TEXT', 'When & where', { isRequired: true, placeholder: 'Bentota Beach Pavilion' }),
    f('venueAddress', 'Venue address', 'TEXTAREA', 'When & where', { placeholder: 'Galle Road, Bentota' }),
    f('mapUrl', 'Google Maps link', 'URL', 'When & where', { helpText: 'Paste the “Share” link from Google Maps' }),
    f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),
    f('events', 'Wedding events', 'LIST', 'Programme', {
      helpText: 'Time: “Sat 12 Jun 2027 · 4:30 PM – 6:30 PM”. Subtitle: “Venue — address”. Description lines starting Dress: get an icon.',
      validation: { max: 8 },
    }),
    f('dressCode', 'Dress code', 'TEXT', 'Guest information', { placeholder: 'Beach formal · ivory, sand & sea tones' }),
    f('dressCodeNote', 'Dress code note', 'TEXTAREA', 'Guest information', { validation: { maxLength: 400 } }),
    f('etiquette', 'Guest etiquette', 'TEXTAREA', 'Guest information', { validation: { maxLength: 500 } }),
    f('foodNote', 'Food information', 'TEXT', 'Guest information', { defaultValue: 'All food served is halal, with vegetarian options available.' }),
    f('specialNotes', 'Special instructions', 'TEXTAREA', 'Guest information', { validation: { maxLength: 500 } }),
    f('coverImage', 'Hero photo (optional)', 'IMAGE', 'Photos', { helpText: 'Shown when a device cannot display the 3D beach' }),
    f('gallery', 'Photo gallery', 'GALLERY', 'Photos', { validation: { max: 24 } }),
    f('faqs', 'Questions & answers', 'LIST', 'Extras', { helpText: 'Title: the question. Description: the answer.', validation: { max: 12 } }),
    f('closingMessage', 'Closing message', 'TEXTAREA', 'Extras', { defaultValue: 'Thank you for being part of our story. We cannot wait to celebrate with you by the sea.', validation: { maxLength: 400 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'You are invited' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', subtitle: 'are getting married', config: { showDate: true } }),
    sec('INTRO', { title: 'An invitation', subtitle: 'With love' }),
    sec('STORY', { title: 'Our story', subtitle: 'How it began', customerCanHide: true }),
    sec('SCHEDULE', { title: 'Wedding events', subtitle: 'The celebrations' }),
    sec('DRESS_CODE', { title: 'Guest information', subtitle: 'Good to know', customerCanHide: true }),
    sec('GALLERY', { title: 'Moments', subtitle: 'Gallery', customerCanHide: true }),
    sec('LOCATION', { title: 'The venue', subtitle: 'Getting there', config: { showMap: true } }),
    sec('COUNTDOWN', { title: 'Until we say yes', subtitle: 'Counting down' }),
    sec('RSVP', { title: 'Will you join us?', subtitle: 'Kindly reply' }),
    sec('FAQ', { title: 'Questions & answers', customerCanHide: true }),
    sec('FOOTER', { title: 'With love', body: '{{closingMessage}}' }),
  ],
  sample: {
    brideName: 'Ayesha', groomName: 'Imran', title: 'Ayesha & Imran’s Wedding', hostNames: 'Ayesha & Imran',
    brideParents: 'Mr. & Mrs. Rizwan Hassan', groomParents: 'Mr. & Mrs. Abdul Hashim',
    hashtag: '#SeasidePromise',
    story: 'We met on a quiet evening walk along Galle Face Green, both stopping to watch the same sunset. A shared love of the sea, long conversations and the blessings of our families turned that chance meeting into a promise.',
    milestones: [
      { time: 'June 2019', title: 'A sunset meeting', description: 'Two strangers, one golden evening by the ocean.' },
      { time: 'March 2022', title: 'Families meet', description: 'Tea, laughter and the first of many family dinners.' },
      { time: 'December 2025', title: 'The promise', description: 'A proposal on the shore at Bentota, just as the tide came in.' },
    ],
    eventDate: '2027-06-12T11:00:00.000Z', endDate: '2027-06-12T16:30:00.000Z', rsvpDeadline: '2027-05-20T18:29:00.000Z',
    venue: 'Bentota Beach Pavilion', venueAddress: 'Galle Road, Bentota, Sri Lanka',
    events: [
      { title: 'Mehndi Night', time: 'Thu 10 Jun 2027 · 6:30 PM – 10:00 PM', subtitle: 'The Palms Garden — Robolgoda, Bentota',
        description: 'An evening of henna, music and family under the palm trees.\nDress: Shades of turquoise and gold' },
      { title: 'Nikah Ceremony', time: 'Sat 12 Jun 2027 · 4:30 PM – 6:00 PM', subtitle: 'Bentota Beach Pavilion — Galle Road, Bentota',
        description: 'Our Nikah beneath the floral arch, as the sun sets over the ocean.\nDress: Beach formal · ivory, sand and sea tones' },
      { title: 'Walima Reception', time: 'Sat 12 Jun 2027 · 7:30 PM – 10:30 PM', subtitle: 'Ocean Terrace — Galle Road, Bentota',
        description: 'Dinner by lantern light on the terrace, with the waves as our music.\nDress: Elegant evening wear' },
    ],
    dressCode: 'Beach formal', dressCodeNote: 'Ivory, sand and soft sea tones are warmly welcomed. Flat or block heels are kindest on the sand.',
    etiquette: 'Please arrive 20 minutes before the ceremony. Kindly keep phones on silent while the Nikah takes place.',
    specialNotes: 'Shuttles run from the hotel lobby to the pavilion every 20 minutes from 3:30 PM.',
    faqs: [
      { title: 'Is the ceremony outdoors?', description: 'Yes, on the beach. In case of rain, everything moves to the covered pavilion beside the shore.' },
      { title: 'Are children welcome?', description: 'Of course. Please include them in your RSVP so we can plan seating and food.' },
      { title: 'Is there parking?', description: 'Free parking is available at the hotel. Shuttles run to the pavilion throughout the afternoon.' },
    ],
    contactName: 'Nadia (sister of the bride)', contactPhone: '+94 77 123 4567', contactEmail: 'hello@seasidepromise.example',
  },
};

// ============================================== muslim engagement (design: preset 'muslim-engagement')

/**
 * Muslim engagement website "Zahra & Rayyan": carved ivory doors, a 3D mihrab hero with
 * lanterns, an unrolling invitation scroll, flip-card ceremonies, an arched couple portrait,
 * coverflow gallery, "before you arrive" notes, RSVP arch and a 3D lantern finale.
 * Rendered by frontend/src/site/muslim-engagement when the theme preset is 'muslim-engagement'.
 */
const MUSLIM_ENGAGEMENT: StarterKit = {
  fields: [
    f('brideName', 'Bride’s first name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Zahra', validation: { maxLength: 30 } }),
    f('brideNameArabic', 'Bride’s name in Arabic', 'TEXT', 'Couple', { placeholder: 'زهراء', validation: { maxLength: 40 } }),
    f('brideRelation', 'Bride’s relation', 'TEXT', 'Couple', { defaultValue: 'D/O', validation: { maxLength: 10 } }),
    f('brideParents', 'Bride’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. Mohamed Rizwan & Mrs. Fathima Rizwan', validation: { maxLength: 150 } }),
    f('groomName', 'Groom’s first name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Rayyan', validation: { maxLength: 30 } }),
    f('groomNameArabic', 'Groom’s name in Arabic', 'TEXT', 'Couple', { placeholder: 'ريان', validation: { maxLength: 40 } }),
    f('groomRelation', 'Groom’s relation', 'TEXT', 'Couple', { defaultValue: 'S/O', validation: { maxLength: 10 } }),
    f('groomParents', 'Groom’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. Abdul Haleem & Mrs. Nusrath Haleem', validation: { maxLength: 150 } }),
    f('story', 'Our story', 'TEXTAREA', 'Couple', { validation: { maxLength: 1200 } }),
    f('hashtag', 'Hashtag', 'TEXT', 'Couple', { placeholder: '#ZahraAndRayyan', validation: { maxLength: 40 } }),
    f('coupleImage', 'Couple picture', 'IMAGE', 'Couple', { helpText: 'Shown in the arch under your story. Leave empty for the illustrated couple.' }),

    f('bismillah', 'Bismillah', 'TEXT', 'Invitation', { defaultValue: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', validation: { maxLength: 120 } }),
    f('blessing', 'Bismillah meaning', 'TEXT', 'Invitation', { defaultValue: 'In the name of Allah, the Most Gracious, the Most Merciful', validation: { maxLength: 120 } }),
    f('greeting', 'Greeting', 'TEXT', 'Invitation', { defaultValue: 'Assalamu Alaikum', validation: { maxLength: 60 } }),
    f('guestGreetingName', 'Greeting name (when the guest is not known)', 'TEXT', 'Invitation', { defaultValue: 'Dear Family & Friends', helpText: 'Personal guest links show the guest’s own name instead.', validation: { maxLength: 60 } }),
    f('message', 'Invitation line', 'TEXTAREA', 'Invitation', {
      defaultValue: 'With the blessings of Allah and our elders, we joyfully request the honour of your presence at the engagement of',
      validation: { maxLength: 300 },
    }),
    f('verseArabic', 'Quran verse (Arabic)', 'TEXTAREA', 'Invitation', { defaultValue: 'وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً', validation: { maxLength: 300 } }),
    f('verseText', 'Verse meaning (English)', 'TEXTAREA', 'Invitation', { defaultValue: 'And He placed between you love and mercy.', validation: { maxLength: 300 } }),
    f('verseRef', 'Verse reference', 'TEXT', 'Invitation', { defaultValue: 'Surah Ar-Rum 30:21', validation: { maxLength: 60 } }),
    f('eventTitle', 'Occasion', 'TEXT', 'Invitation', { defaultValue: 'Engagement', validation: { maxLength: 40 } }),
    f('eventTitleArabic', 'Occasion in Arabic', 'TEXT', 'Invitation', { defaultValue: 'الخطوبة', validation: { maxLength: 40 } }),
    f('heroLine', 'Line under your names', 'TEXT', 'Invitation', { defaultValue: 'are getting engaged', validation: { maxLength: 60 } }),

    f('eventDate', 'Date & start time', 'DATETIME', 'When & where', { isRequired: true, helpText: 'Shown under your names and used for the countdown' }),
    f('venue', 'Venue', 'TEXT', 'When & where', { isRequired: true, placeholder: 'The Grand Crescent Hall' }),
    f('venueAddress', 'Venue address', 'TEXTAREA', 'When & where', { placeholder: 'Marine Drive, Colombo 03' }),
    f('location', 'City & country', 'TEXT', 'When & where', { defaultValue: 'Colombo, Sri Lanka', validation: { maxLength: 60 } }),
    f('mapUrl', 'Google Maps link', 'URL', 'When & where', { helpText: 'Paste the “Share” link from Google Maps' }),
    f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),

    f('tagline', 'Ceremonies tagline', 'TEXT', 'Programme', { defaultValue: 'A little attar, a little laughter, a lifetime of barakah', validation: { maxLength: 100 } }),
    f('events', 'Ceremonies', 'LIST', 'Programme', {
      helpText: 'Title: “Quran & Dua | تلاوة ودعاء” (Arabic after | optional). Time: “21st Mar 2027 · 4:30 PM”. Subtitle: hall or room. Description: first line is the summary, each next line a numbered step.',
      validation: { max: 6 },
    }),
    f('moments', 'Gallery', 'LIST', 'Photos', { helpText: 'Each item: a photo and its caption (title). Items without a photo show an illustrated arch.', validation: { max: 12 } }),
    f('notes', 'Before you arrive', 'LIST', 'Good to know', { helpText: 'Title and description. Mention dress, venue/parking, stay or gifts to get the matching icon; the venue note gets a maps button.', validation: { max: 6 } }),

    f('closingArabic', 'Closing dua (Arabic)', 'TEXT', 'Closing', { defaultValue: 'بَارَكَ اللَّهُ لَكُمَا', validation: { maxLength: 120 } }),
    f('closingMessage', 'Closing dua (English)', 'TEXT', 'Closing', { defaultValue: 'Barakallahu lakuma — may Allah bless you both', validation: { maxLength: 150 } }),
    f('musicUrl', 'Background nasheed (audio link)', 'URL', 'Closing', { helpText: 'Optional. Plays when the doors open, with a play/pause button.' }),
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'Tap to open' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', subtitle: 'Together with their families' }),
    sec('INTRO', { title: 'Invitation' }),
    sec('SCHEDULE', { title: 'The Ceremonies', body: 'Tap a card to see the programme ✦' }),
    sec('STORY', { title: 'the Couple', subtitle: 'Meet', customerCanHide: true }),
    sec('GALLERY', { title: 'Gallery', subtitle: 'Moments we treasure', body: 'Swipe or tap the side photos', customerCanHide: true }),
    sec('DRESS_CODE', { title: 'Before You Arrive', subtitle: 'A few gentle notes', customerCanHide: true }),
    sec('RSVP', {
      title: 'Will you join us?', subtitle: 'There is a place for you here',
      body: 'Under the glow of the lanterns, surrounded by family and duas, our two families take their first step together. We’ve saved you a seat.',
    }),
    sec('FOOTER', { title: 'Until Forever', subtitle: 'Every moment brings us closer', body: 'To a lifetime of togetherness.' }),
  ],
  sample: {
    brideName: 'Zahra', groomName: 'Rayyan', title: 'Zahra & Rayyan’s Engagement', hostNames: 'Zahra & Rayyan',
    brideNameArabic: 'زهراء', brideRelation: 'D/O', brideParents: 'Mr. Mohamed Rizwan & Mrs. Fathima Rizwan',
    groomNameArabic: 'ريان', groomRelation: 'S/O', groomParents: 'Mr. Abdul Haleem & Mrs. Nusrath Haleem',
    story: 'It began at a friend’s iftar, over a plate of dates and a long debate about the best kottu in Colombo. With istikhara, patience and two very involved families, a quiet friendship became a promise. Now, with our ummas and vappas beside us, we take the first step towards our Nikah, Insha’Allah.',
    hashtag: '#ZahraAndRayyan',
    eventDate: '2027-03-21T11:00:00.000Z', rsvpDeadline: '2027-03-10T18:29:00.000Z',
    venue: 'The Grand Crescent Hall', venueAddress: 'Marine Drive, Colombo', location: 'Colombo, Sri Lanka',
    events: [
      { title: 'Quran & Dua | تلاوة ودعاء', time: '21st Mar 2027 · 4:30 PM', subtitle: 'Prayer Hall, Ground Floor',
        description: 'We begin with the recitation of the Holy Quran and a dua for barakah upon the two families.\nRecitation of Surah Al-Fatiha\nShort bayan by the Moulavi\nDua for the couple' },
      { title: 'The Engagement | الخطوبة', time: '21st Mar 2027 · 5:30 PM', subtitle: 'The Grand Crescent Hall',
        description: 'Our families formally give their word — rings are exchanged and the Nikah date is announced, Insha’Allah.\nFamilies welcome each other\nExchange of rings\nGift trays (seer) presented\nNikah date announced' },
      { title: 'Dinner | العشاء', time: '21st Mar 2027 · 7:30 PM', subtitle: 'Crescent Hall Dining',
        description: 'After Maghrib and Isha, join us for a family feast — buriyani, watalappan and plenty of falooda.\nMaghrib & Isha prayer break\nChicken buriyani & sides\nWatalappan, dates & falooda' },
    ],
    moments: [
      { title: 'The iftar where it began' },
      { title: 'Families meet over tea' },
      { title: 'Eid together' },
      { title: 'Alhamdulillah, a yes' },
    ],
    notes: [
      { title: 'Dress for the occasion', description: 'Modest, festive attire — abaya, shalwar, saree with shawl, kurta or sarong & thoppi. Soft pastels welcome.' },
      { title: 'Meet us in Colombo', description: 'The Grand Crescent Hall is on Marine Drive. Parking and a prayer space are available on site.' },
      { title: 'Make yourself at home', description: 'Travelling from Kandy, Batticaloa or abroad? Reach our families and we’ll gladly help with stay.' },
      { title: 'Your duas are our gift', description: 'Bring your duas, your smiles and your appetite. Having you with us is the greatest blessing.' },
    ],
  },
};

// ================================================ nikkah bloom (design: preset 'nikkah-bloom')

/**
 * Nikkah ceremony website "Nikkah Bloom": sheer curtains part on a dusk scene, an ivory
 * mihrab card with blush roses rises and tilts in 3D, brass lanterns swing, Three.js
 * sky-lanterns and petals drift past a mosque skyline. Rendered by
 * frontend/src/site/nikkah-bloom when the theme preset is 'nikkah-bloom'.
 * Field keys are a superset of the wedding kit, so wedding content carries over.
 */
const NIKKAH_BLOOM: StarterKit = {
  fields: [
    f('brideName', 'Bride’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Sara', validation: { maxLength: 40 } }),
    f('groomName', 'Groom’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Hamza', validation: { maxLength: 40 } }),
    f('familiesSignoff', 'Signed by', 'TEXT', 'Couple', { placeholder: 'Sara & Hamza’s Families', helpText: 'Shown under “With Love,” on the card. Leave empty for “<bride> & <groom>’s Families”.', validation: { maxLength: 80 } }),
    f('story', 'Our story', 'TEXTAREA', 'Couple', { validation: { maxLength: 1500 } }),
    f('storyImage', 'Couple photo', 'IMAGE', 'Couple', { helpText: 'Shown in a golden arch next to your story' }),
    f('hashtag', 'Wedding hashtag', 'TEXT', 'Couple', { placeholder: '#SaraWedsHamza', validation: { maxLength: 40 } }),

    f('bismillah', 'Bismillah', 'TEXT', 'Invitation card', { defaultValue: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', validation: { maxLength: 120 } }),
    f('blessing', 'Opening line', 'TEXTAREA', 'Invitation card', { defaultValue: 'With the blessings of Allah and the love of our families, we cordially invite you to the', validation: { maxLength: 200 } }),
    f('ceremonyTitle', 'Ceremony', 'TEXT', 'Invitation card', { defaultValue: 'Nikkah', validation: { maxLength: 30 } }),
    f('ceremonySubtitle', 'Line under the ceremony', 'TEXT', 'Invitation card', { defaultValue: 'Ceremony of', validation: { maxLength: 40 } }),
    f('tagline', 'Tagline', 'TEXT', 'Invitation card', { defaultValue: 'Two hearts, one faith, one beautiful journey.', validation: { maxLength: 100 } }),
    f('timeNote', 'Note under the time', 'TEXT', 'Invitation card', { defaultValue: 'Onwards', validation: { maxLength: 30 } }),
    f('presenceNote', 'Closing line', 'TEXT', 'Invitation card', { defaultValue: 'Your presence will make this special occasion even more meaningful.', validation: { maxLength: 150 } }),
    f('plaqueText', 'Plaque text', 'TEXT', 'Invitation card', { defaultValue: 'A day of prayers, a lifetime of togetherness', validation: { maxLength: 80 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Invitation card', { defaultValue: 'With joy in our hearts and gratitude to Allah, we invite you to witness the beginning of our journey together.', validation: { maxLength: 600 } }),
    f('verseArabic', 'Quran verse (Arabic)', 'TEXTAREA', 'Invitation card', {
      defaultValue: 'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
      validation: { maxLength: 600 },
    }),
    f('verseText', 'Verse meaning (English)', 'TEXTAREA', 'Invitation card', {
      defaultValue: 'And among His signs is that He created for you spouses from among yourselves, that you may find tranquillity in them; and He placed between you affection and mercy.',
      validation: { maxLength: 600 },
    }),
    f('verseRef', 'Verse reference', 'TEXT', 'Invitation card', { defaultValue: 'Surah Ar-Rum 30:21', validation: { maxLength: 60 } }),

    ...LOGISTICS,
    f('gallery', 'Photo gallery', 'GALLERY', 'Photos', { validation: { max: 24 }, helpText: 'Shown on a 3D ring of golden arches' }),
    SCHEDULE_FIELD('Programme'),
    ...DRESS,
    f('giftInfo', 'Gift note', 'TEXTAREA', 'Extras', { validation: { maxLength: 500 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'Tap to open' }),
    sec('HERO', { title: '{{ceremonyTitle}}', subtitle: '{{tagline}}', config: { showDate: true } }),
    sec('INTRO', { title: 'Quran verse', subtitle: 'In the name of Allah', customerCanHide: true }),
    sec('STORY', { title: 'Our Story', subtitle: 'How it all began', customerCanHide: true }),
    sec('EVENT_DETAILS', { title: 'The Celebration', subtitle: 'Save the date' }),
    sec('SCHEDULE', { title: 'Programme', subtitle: 'The order of the day', customerCanHide: true }),
    sec('GALLERY', { title: 'Gallery', subtitle: 'Moments we treasure', customerCanHide: true }),
    sec('LOCATION', { title: 'The Venue', subtitle: 'Getting there', config: { showMap: true } }),
    sec('DRESS_CODE', { title: 'Dress Code', subtitle: 'A gentle note', customerCanHide: true }),
    sec('COUNTDOWN', { title: 'Until We Say Qubool', subtitle: 'Counting the blessed days' }),
    sec('RSVP', { title: 'Will You Join Us?', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('GIFTS', { title: 'Gifts', subtitle: 'With gratitude', customerCanHide: true }),
    sec('CONTACT', { title: 'Questions?', subtitle: 'We are here to help', customerCanHide: true }),
    sec('FOOTER', { title: '{{plaqueText}}', body: '{{familiesSignoff}}' }),
  ],
  sample: {
    brideName: 'Sara', groomName: 'Hamza', title: 'Sara & Hamza’s Nikkah', hostNames: 'Sara & Hamza',
    familiesSignoff: 'Sara & Hamza’s Families',
    venue: 'Al-Noor Banquet Hall', venueAddress: 'Model Town, Lahore',
    story: 'Our families met over chai one rainy evening in Lahore. A few cups (and many duas) later, two strangers found a friendship rooted in faith, and with the blessing of our parents, a promise to walk this journey together.',
    hashtag: '#SaraWedsHamza',
    schedule: [
      { time: '4:00 PM', title: 'Guests arrive', description: 'Welcome drinks and rose-water' },
      { time: '4:30 PM', title: 'Nikkah ceremony', description: 'Khutbah, ijab & qubool and duas' },
      { time: '6:00 PM', title: 'Dinner', description: 'A family feast in the main hall' },
    ],
    dressCode: 'Formal · Pastels', dressCodeNote: 'Soft blush, ivory and sage tones are warmly welcomed.',
    giftInfo: 'Your duas are the most precious gift. If you wish, a gift box will be at the entrance.',
    contactName: 'Ayesha (sister of the bride)', contactPhone: '+92 300 1234567',
  },
};

export const STARTER_KITS: Record<string, StarterKit> = {
  wedding: WEDDING,
  birthday: BIRTHDAY,
  engagement: ENGAGEMENT,
  anniversary: ANNIVERSARY,
  corporate: CORPORATE,
};

/** Fallback for custom categories: a general celebration site. */
export const GENERIC_KIT: StarterKit = {
  fields: [
    f('title', 'Event title', 'TEXT', 'Event', { isRequired: true }),
    f('hostNames', 'Hosted by', 'TEXT', 'Event'),
    f('message', 'Invitation message', 'TEXTAREA', 'Event', { defaultValue: 'You are warmly invited to celebrate with us.' }),
    ...LOGISTICS,
    ...MEDIA,
    SCHEDULE_FIELD(),
    ...DRESS,
  ],
  sections: [
    sec('OPENING', { title: '{{title}}', subtitle: 'Tap to open' }),
    sec('HERO', { title: '{{title}}', subtitle: 'Hosted by {{hostNames}}', config: { showDate: true } }),
    sec('COUNTDOWN', { title: 'Counting down' }),
    sec('INTRO', { title: 'You are invited' }),
    sec('EVENT_DETAILS', { title: 'Details' }),
    sec('SCHEDULE', { title: 'Programme', customerCanHide: true }),
    sec('GALLERY', { title: 'Gallery', customerCanHide: true }),
    sec('LOCATION', { title: 'Location', config: { showMap: true } }),
    sec('RSVP', { title: 'RSVP' }),
    sec('FOOTER', { body: 'We hope to see you there.' }),
  ],
  sample: { title: 'Summer Garden Party', hostNames: 'The Silva Family', venue: 'The Rose Garden', venueAddress: '5 Flower Lane, Kandy' },
};

/** Designs with their own renderer bring their own structure, whatever the category. */
// ============================================================== birthday bash (3D birthday design)

/**
 * The 3D birthday design ('birthday-bash'): envelope intro that greets the guest by name,
 * a Three.js cake with one candle per year, an extruded age number, the hosts' letter,
 * flip-tile countdown, details with a 3D map pin, party plan, polaroid wall, a record
 * player for the song, a wishes wall and a personal RSVP. Field keys are a superset of
 * the plain birthday kit, so birthday websites keep their content when moved onto it.
 */
const BIRTHDAY_BASH: StarterKit = {
  fields: [
    f('celebrantName', 'Birthday person', 'TEXT', 'Celebrant', { isRequired: true, placeholder: 'Kavya', validation: { maxLength: 60 } }),
    f('age', 'Turning (age)', 'NUMBER', 'Celebrant', { isRequired: true, helpText: 'Sets the candles on the cake and the big 3D number', validation: { min: 1, max: 100 } }),
    f('partyTheme', 'Party theme', 'TEXT', 'Celebrant', { placeholder: 'Glow party', validation: { maxLength: 60 } }),
    f('message', 'Invitation line', 'TEXTAREA', 'Celebrant', { defaultValue: 'Come celebrate with cake, music and lots of fun!', validation: { maxLength: 300 } }),
    f('hostNames', 'Hosted by', 'TEXT', 'Hosts’ letter', { placeholder: 'Amma & Thaththa', validation: { maxLength: 80 } }),
    f('letter', 'Letter to your guests', 'TEXTAREA', 'Hosts’ letter', { helpText: 'Shown as a handwritten letter', validation: { maxLength: 1200 } }),
    ...LOGISTICS,
    ...MEDIA,
    SCHEDULE_FIELD('Party plan'),
    ...DRESS,
    f('songTitle', 'Song title', 'TEXT', 'Music', { placeholder: 'Happy Birthday', validation: { maxLength: 80 } }),
    f('songArtist', 'Artist', 'TEXT', 'Music', { validation: { maxLength: 80 } }),
    f('songUrl', 'Song link (MP3)', 'URL', 'Music', { helpText: 'A direct link to an .mp3 file. Leave empty to play a Happy Birthday tune.' }),
    f('wishes', 'Wishes wall', 'LIST', 'Wishes', { helpText: 'Each item: a name (title) and their wish (description). A guest’s own RSVP note shows on their personal invitation.', validation: { max: 24 } }),
    f('rsvpDetails', 'Extra RSVP details', 'LIST', 'RSVP', { helpText: 'Add any extra notes guests should see while replying. Each item has a heading and a short detail.' }),
    f('giftInfo', 'Gift information', 'TEXTAREA', 'Extras', { validation: { maxLength: 500 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: 'You’re invited', subtitle: 'Tap the envelope to open' }),
    sec('HERO', { title: '{{celebrantName}}', subtitle: 'is turning {{age}}!', config: { showDate: true } }),
    sec('INTRO', { title: 'A note from {{hostNames}}' }),
    sec('COUNTDOWN', { title: 'The party starts in' }),
    sec('EVENT_DETAILS', { title: 'Party details' }),
    sec('SCHEDULE', { title: 'Party plan', customerCanHide: true }),
    sec('GALLERY', { title: 'Photo wall', customerCanHide: true }),
    sec('MUSIC', { title: 'Party anthem', customerCanHide: true }),
    sec('WISHES', { title: 'Wishes wall', customerCanHide: true }),
    sec('GIFTS', { title: 'Gifts', customerCanHide: true }),
    sec('RSVP', { title: 'Will you be there?', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('FOOTER', { body: 'See you at the party!' }),
  ],
  sample: {
    celebrantName: 'Kavya', age: 21, partyTheme: 'Glow party', hostNames: 'Amma & Thaththa',
    message: 'Come celebrate with cake, music and lots of fun!',
    letter: 'Twenty-one years ago our little girl arrived and filled our home with laughter. This year we want to celebrate her with the people who made those years so special. Come hungry, come ready to dance, and bring your loudest birthday song.',
    venue: 'Skyline Rooftop Lounge', venueAddress: '88 Marine Drive, Colombo 03', dressCode: 'Dress to shine',
    dressCodeNote: 'Anything sparkly, bright or glowing.',
    schedule: [
      { time: '7:00 PM', title: 'Doors open', description: 'Welcome drinks and the photo booth' },
      { time: '8:00 PM', title: 'Dinner', description: 'Buffet on the terrace' },
      { time: '9:00 PM', title: 'Cake & candles', description: 'Sing loud, then make a wish' },
      { time: '9:30 PM', title: 'Dance floor', description: 'DJ till late' },
    ],
    songTitle: 'Happy Birthday', songArtist: 'Everyone, together',
    rsvpDetails: [
      { title: 'Arrive by', description: '6:30 PM so we can start the surprise together.' },
      { title: 'Bring along', description: 'Your dancing shoes and biggest birthday smile.' },
    ],
    wishes: [
      { title: 'Nethmi', description: 'Happiest birthday, superstar! Can’t wait to dance with you.' },
      { title: 'Uncle Ravi', description: 'Twenty-one already! Wishing you every success and joy.' },
      { title: 'Kavindu', description: 'Save me a slice of that cake!' },
    ],
    giftInfo: 'Your presence is the best gift. If you would like to bring something, a handwritten card would mean the world.',
    contactName: 'Amma', contactPhone: '+94 77 123 4567',
  },
};

// ============================================================== thirumanam (Tamil Hindu wedding)

/**
 * Thirumanam ('thirumanam'): a Tamil Hindu wedding website in ivory and gold. An envelope with
 * a "உ" seal greets the guest by name; a temple arch frames the couple under a swaying toran,
 * with Ganesha, brass lamps and falling petals in 3D; then the blessing, the Muhurtham and
 * reception cards with maps, a flip countdown, photos, a personal RSVP, calendar and share.
 */
const THIRUMANAM: StarterKit = {
  fields: [
    f('brideName', 'Bride’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Priya', validation: { maxLength: 60 } }),
    f('groomName', 'Groom’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Karthik', validation: { maxLength: 60 } }),
    f('brideProfession', 'Bride’s profession', 'TEXT', 'Couple', { placeholder: 'Architect', validation: { maxLength: 80 } }),
    f('groomProfession', 'Groom’s profession', 'TEXT', 'Couple', { placeholder: 'Software engineer', validation: { maxLength: 80 } }),
    f('bridePortrait', 'Bride portrait', 'IMAGE', 'Couple photos', { helpText: 'A separate portrait for the bride’s profile card.' }),
    f('groomPortrait', 'Groom portrait', 'IMAGE', 'Couple photos', { helpText: 'A separate portrait for the groom’s profile card.' }),
    f('brideParents', 'Bride’s parents', 'TEXT', 'Families', { placeholder: 'Mr. & Mrs. Sivakumar', validation: { maxLength: 100 } }),
    f('groomParents', 'Groom’s parents', 'TEXT', 'Families', { placeholder: 'Mr. & Mrs. Rajendran', validation: { maxLength: 100 } }),
    f('tamilTitle', 'Tamil heading', 'TEXT', 'Invitation', { defaultValue: 'திருமண அழைப்பிதழ்', helpText: 'Shown above the names. Leave empty to hide.', validation: { maxLength: 60 } }),
    f('blessing', 'Blessing line', 'TEXT', 'Invitation', { defaultValue: 'With the blessings of the Almighty', validation: { maxLength: 100 } }),
    f('message', 'Invitation message', 'TEXTAREA', 'Invitation', { defaultValue: 'Together with their families, we joyfully invite you to the wedding celebration of', validation: { maxLength: 300 } }),
    f('presenceNote', 'Closing line', 'TEXT', 'Invitation', { defaultValue: 'Your gracious presence and blessings are lovingly requested.', validation: { maxLength: 160 } }),
    f('coverImage', 'Couple photo', 'IMAGE', 'Photos', { helpText: 'Shown inside the temple arch' }),
    f('eventDate', 'Muhurtham starts', 'DATETIME', 'Wedding ceremony', { isRequired: true }),
    f('endDate', 'Muhurtham ends', 'DATETIME', 'Wedding ceremony'),
    f('venue', 'Ceremony venue', 'TEXT', 'Wedding ceremony', { isRequired: true, placeholder: 'Sri Murugan Kovil' }),
    f('venueAddress', 'Ceremony address', 'TEXTAREA', 'Wedding ceremony', { placeholder: 'Temple Road, Jaffna' }),
    f('mapUrl', 'Ceremony Google Maps link', 'URL', 'Wedding ceremony', { helpText: 'Paste the “Share” link from Google Maps' }),
    f('receptionTitle', 'Reception title', 'TEXT', 'Lunch & reception', { defaultValue: 'Wedding Lunch & Reception', helpText: 'Leave the venue empty to hide this card.', validation: { maxLength: 60 } }),
    f('receptionWhen', 'Reception time', 'TEXT', 'Lunch & reception', { placeholder: 'Following the wedding ceremony', validation: { maxLength: 80 } }),
    f('receptionVenue', 'Reception venue', 'TEXT', 'Lunch & reception', { placeholder: 'Lotus Grand Hall', validation: { maxLength: 100 } }),
    f('receptionAddress', 'Reception address', 'TEXTAREA', 'Lunch & reception', { validation: { maxLength: 200 } }),
    f('receptionMapUrl', 'Reception Google Maps link', 'URL', 'Lunch & reception'),
    f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),
    f('gallery', 'Photo gallery', 'GALLERY', 'Photos', { validation: { max: 24 } }),
    f('dressCode', 'Dress code', 'TEXT', 'Extras', { placeholder: 'Traditional attire', validation: { maxLength: 60 } }),
    f('giftInfo', 'Gift note', 'TEXTAREA', 'Extras', { validation: { maxLength: 500 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: 'Together with our families, we warmly welcome you', subtitle: 'Tap to enter the celebration' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', config: { showDate: true } }),
    sec('INTRO', { title: '{{blessing}}' }),
    sec('EVENT_DETAILS', { title: 'Wedding events', subtitle: 'Subha Muhurtham' }),
    sec('COUNTDOWN', { title: 'Time until we say I do' }),
    sec('GALLERY', { title: 'Moments', customerCanHide: true }),
    sec('GIFTS', { title: 'Blessings & gifts', customerCanHide: true }),
    sec('RSVP', { title: 'Will you bless us with your presence?', subtitle: 'Kindly reply by {{rsvpDeadline}}' }),
    sec('FOOTER', { body: 'With love & blessings' }),
  ],
  sample: {
    brideName: 'Priya', groomName: 'Karthik', brideProfession: 'Architect', groomProfession: 'Software engineer', brideParents: 'Mr. & Mrs. Sivakumar', groomParents: 'Mr. & Mrs. Rajendran',
    tamilTitle: 'திருமண அழைப்பிதழ்', blessing: 'With the blessings of the Almighty',
    message: 'Together with their families, we joyfully invite you to the wedding celebration of',
    presenceNote: 'Your gracious presence and blessings are lovingly requested.',
    venue: 'Sri Murugan Kovil', venueAddress: 'Temple Road, Jaffna',
    receptionTitle: 'Wedding Lunch & Reception', receptionWhen: 'Following the wedding ceremony', receptionVenue: 'Lotus Grand Hall', receptionAddress: 'Station Road, Jaffna',
    dressCode: 'Traditional attire',
    giftInfo: 'Your blessings are the greatest gift. If you wish to give a gift, a contribution towards our new home would be cherished.',
    contactName: 'Sivakumar family', contactPhone: '+94 77 123 4567',
  },
};

// =================================================== eternal vows (design: preset 'eternal-vows')

/**
 * Ultra-realistic 3D wedding pavilion (Three.js + R3F + Drei + GSAP ScrollTrigger + Lenis +
 * Lottie + tsParticles + CSS 3D Transforms) with automatic anime-style couple portraits.
 * Rendered by frontend/src/site/eternal-vows when theme preset is 'eternal-vows'.
 */
const ETERNAL_VOWS: StarterKit = {
  fields: [
    f('brideName', 'Bride’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Aanya', validation: { maxLength: 40 } }),
    f('groomName', 'Groom’s name', 'TEXT', 'Couple', { isRequired: true, placeholder: 'Rohan', validation: { maxLength: 40 } }),
    f('brideParents', 'Bride’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. & Mrs. Vikram Perera', validation: { maxLength: 150 } }),
    f('groomParents', 'Groom’s parents', 'TEXT', 'Couple', { placeholder: 'Mr. & Mrs. Sanjay Fernando', validation: { maxLength: 150 } }),
    f('bridePortrait', 'Bride portrait (Real or Auto-Anime)', 'IMAGE', 'Anime & Couple Portraits', {
      helpText: 'Upload a real photo — Auto-Anime turns it into a custom anime portrait for the 3D showcase.',
    }),
    f('groomPortrait', 'Groom portrait (Real or Auto-Anime)', 'IMAGE', 'Anime & Couple Portraits', {
      helpText: 'Upload a real photo — Auto-Anime turns it into a custom anime portrait for the 3D showcase.',
    }),
    f('storyImage', 'Couple hero portrait (Real or Auto-Anime)', 'IMAGE', 'Anime & Couple Portraits', {
      helpText: 'Displayed in the 3D crystal frame and story section.',
    }),
    f('message', 'Invitation message', 'TEXTAREA', 'Couple', {
      defaultValue: 'Two hearts, one timeless promise. With the blessings of our families, we invite you to celebrate the beginning of our forever under a canopy of starlight and sakura.',
      validation: { maxLength: 600 },
    }),
    f('familyMessage', 'Family blessing', 'TEXTAREA', 'Couple', {
      defaultValue: 'Together with our parents, whose love and guidance brought us to this moment, we warmly welcome you to share our joy.',
      validation: { maxLength: 400 },
    }),
    f('hashtag', 'Wedding hashtag', 'TEXT', 'Couple', { placeholder: '#EternalVows2027', validation: { maxLength: 40 } }),
    f('story', 'How we met', 'TEXTAREA', 'Our story', { validation: { maxLength: 1500 } }),
    f('milestones', 'Story milestones', 'LIST', 'Our story', { helpText: 'Time: when (e.g. Autumn 2021). Title, description, and optional photo.', validation: { max: 8 } }),
    f('eventDate', 'Wedding date & time', 'DATETIME', 'When & where', { isRequired: true, helpText: 'Drives the live 3D countdown' }),
    f('endDate', 'End time', 'DATETIME', 'When & where'),
    f('venue', 'Venue name', 'TEXT', 'When & where', { isRequired: true, placeholder: 'Shangri-La Glass Conservatory' }),
    f('venueAddress', 'Venue address', 'TEXTAREA', 'When & where', { placeholder: '1 Galle Face, Colombo 02, Sri Lanka' }),
    f('mapUrl', 'Google Maps link', 'URL', 'When & where', { helpText: 'Paste the Google Maps share link' }),
    f('rsvpDeadline', 'RSVP deadline', 'DATETIME', 'RSVP'),
    f('events', 'Wedding programme', 'LIST', 'Programme', {
      helpText: 'Time: “Sat 14 Aug 2027 · 4:30 PM”. Subtitle: “Venue — address”. Lines starting Dress: get an icon.',
      validation: { max: 8 },
    }),
    f('dressCode', 'Dress code', 'TEXT', 'Guest information', { placeholder: 'Black tie · Champagne, plum & ivory' }),
    f('dressCodeNote', 'Dress code note', 'TEXTAREA', 'Guest information', { validation: { maxLength: 400 } }),
    f('etiquette', 'Guest etiquette', 'TEXTAREA', 'Guest information', { validation: { maxLength: 500 } }),
    f('foodNote', 'Dining & hospitality', 'TEXT', 'Guest information', { defaultValue: 'Curated five-course dinner with vegetarian, vegan and halal options.' }),
    f('specialNotes', 'Arrival & parking', 'TEXTAREA', 'Guest information', { validation: { maxLength: 500 } }),
    f('coverImage', 'Cover photo (optional)', 'IMAGE', 'Photos', { helpText: 'Shown as fallback if WebGL is unavailable' }),
    f('gallery', 'Anime & wedding gallery', 'GALLERY', 'Photos', { validation: { max: 24 }, helpText: 'Upload real photos and auto-convert them to anime art' }),
    f('glbModelUrl', 'Custom Blender GLB model URL (optional)', 'URL', '3D & Motion', { helpText: 'Optional https:// link to a custom .glb/.gltf Blender model' }),
    f('splineSceneUrl', 'Custom Spline scene URL (optional)', 'URL', '3D & Motion', { helpText: 'Optional https://my.spline.design/... embed URL' }),
    f('musicStyle', 'Built-in wedding melody', 'SELECT', 'Music & Audio', { options: ['piano-harp', 'sufi-strings'], defaultValue: 'piano-harp', helpText: 'Built-in wedding music when no custom MP3 URL is set' }),
    f('musicUrl', 'Custom wedding MP3 URL (optional)', 'URL', 'Music & Audio', { helpText: 'Paste an https:// .mp3 audio link, or leave blank to use the built-in wedding melody' }),
    f('faqs', 'Questions & answers', 'LIST', 'Extras', { helpText: 'Title: question. Description: answer.', validation: { max: 12 } }),
    f('closingMessage', 'Closing note', 'TEXTAREA', 'Extras', { defaultValue: 'Your presence is the greatest gift we could ever ask for. We cannot wait to celebrate with you.', validation: { maxLength: 400 } }),
    ...CONTACT,
  ],
  sections: [
    sec('OPENING', { title: '{{brideName}} & {{groomName}}', subtitle: 'You are cordially invited' }),
    sec('HERO', { title: '{{brideName}} & {{groomName}}', subtitle: 'Invite you to their wedding', config: { showDate: true } }),
    sec('INTRO', { title: 'The Invitation', subtitle: 'With our families' }),
    sec('STORY', { title: 'Our Story', subtitle: 'Written in the stars', customerCanHide: true }),
    sec('SCHEDULE', { title: 'The Celebrations', subtitle: 'Wedding Programme' }),
    sec('DRESS_CODE', { title: 'Guest Guide', subtitle: 'Attire & Hospitality', customerCanHide: true }),
    sec('GALLERY', { title: 'Captured Moments', subtitle: 'Anime & Photo Gallery', customerCanHide: true }),
    sec('LOCATION', { title: 'The Conservatory', subtitle: 'Venue & Directions', config: { showMap: true } }),
    sec('COUNTDOWN', { title: 'Counting Every Heartbeat', subtitle: 'Until We Say I Do' }),
    sec('RSVP', { title: 'Kindly Reply', subtitle: 'Reserve Your Seat' }),
    sec('FAQ', { title: 'Good to Know', customerCanHide: true }),
    sec('FOOTER', { title: 'Forever Begins', body: '{{closingMessage}}' }),
  ],
  sample: {
    brideName: 'Aanya', groomName: 'Rohan', title: 'Aanya & Rohan’s Wedding', hostNames: 'Aanya & Rohan',
    brideParents: 'Mr. & Mrs. Vikram Perera', groomParents: 'Mr. & Mrs. Sanjay Fernando',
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
    story: 'What began as a rainy evening conversation over coffee and sketchbooks grew into five unforgettable years of shared adventures, midnight drives, and quiet Sunday mornings. Now, we step into our next chapter together.',
    milestones: [
      { time: 'October 2022', title: 'First Rainy Coffee', description: 'Two umbrellas, one tiny café table, and three hours that felt like five minutes.' },
      { time: 'May 2024', title: 'Kyoto Under Sakura', description: 'Wandering lantern-lit streets beneath cherry blossoms when we knew this was forever.' },
      { time: 'December 2026', title: 'The Proposal', description: 'Under a canopy of fairy lights by the water, a ring and a tearful yes.' },
    ],
    eventDate: '2027-08-14T11:30:00.000Z', endDate: '2027-08-14T18:00:00.000Z', rsvpDeadline: '2027-07-20T18:29:00.000Z',
    venue: 'Shangri-La Glass Conservatory', venueAddress: '1 Galle Face, Colombo 02, Sri Lanka',
    events: [
      { title: 'Welcome High Tea & Portraits', time: 'Fri 13 Aug 2027 · 4:30 PM – 7:00 PM', subtitle: 'Garden Pavilion — 1 Galle Face, Colombo',
        description: 'An intimate twilight gathering with acoustic strings and custom anime portrait keepsakes.\nDress: Pastel Garden Chic' },
      { title: 'The Wedding Ceremony', time: 'Sat 14 Aug 2027 · 5:00 PM – 6:30 PM', subtitle: 'Shangri-La Glass Conservatory — Colombo 02',
        description: 'Vows exchanged beneath the crystal arch as golden hour settles over the skyline.\nDress: Black tie · Champagne, plum & ivory' },
      { title: 'Starlight Banquet & Waltz', time: 'Sat 14 Aug 2027 · 7:30 PM – 11:30 PM', subtitle: 'Grand Crystal Ballroom — Colombo 02',
        description: 'Candlelit five-course dining, champagne toasts, and dancing under the chandelier.\nDress: Formal Evening Attire' },
    ],
    dressCode: 'Black Tie · Champagne, Plum & Ivory',
    dressCodeNote: 'Evening gowns, tuxedos, or formal traditional attire in champagne, deep plum, dusty rose, or ivory tones.',
    etiquette: 'Please arrive 25 minutes prior to the ceremony. We kindly request an unplugged ceremony during the vows.',
    specialNotes: 'Complimentary valet parking is available at the main conservatory porte-cochère.',
    faqs: [
      { title: 'How do the anime portraits work?', description: 'Upload any real photo in the editor and our Auto-Anime Studio converts it into a custom illustrated portrait for your invitation.' },
      { title: 'Is there valet parking?', description: 'Yes, complimentary valet parking is available at the main entrance from 4:00 PM onwards.' },
      { title: 'Can I note dietary preferences?', description: 'Yes, please include any allergies or dietary preferences in the RSVP form below.' },
    ],
    contactName: 'Kavya (Maid of Honour)', contactPhone: '+94 77 889 4412', contactEmail: 'rsvp@eternalvows.example',
  },
};

export const DESIGN_KITS: Record<string, StarterKit> = {
  nikah: NIKAH,
  'noor-e-nikah': NOOR_E_NIKAH,
  'seaside-promise': SEASIDE_PROMISE,
  'muslim-engagement': MUSLIM_ENGAGEMENT,
  'nikkah-bloom': NIKKAH_BLOOM,
  'corporate-elegance': CORPORATE_ELEGANCE,
  'birthday-bash': BIRTHDAY_BASH,
  thirumanam: THIRUMANAM,
  'eternal-vows': ETERNAL_VOWS,
};

export const starterKitFor = (categorySlug?: string | null, preset?: string | null): StarterKit =>
  (preset && DESIGN_KITS[preset]) || (categorySlug && STARTER_KITS[categorySlug]) || GENERIC_KIT;
