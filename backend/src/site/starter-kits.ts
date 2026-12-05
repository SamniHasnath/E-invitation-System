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
export const DESIGN_KITS: Record<string, StarterKit> = { nikah: NIKAH, 'seaside-promise': SEASIDE_PROMISE, 'muslim-engagement': MUSLIM_ENGAGEMENT, 'nikkah-bloom': NIKKAH_BLOOM };

export const starterKitFor = (categorySlug?: string | null, preset?: string | null): StarterKit =>
  (preset && DESIGN_KITS[preset]) || (categorySlug && STARTER_KITS[categorySlug]) || GENERIC_KIT;
