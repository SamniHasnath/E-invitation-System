/**
 * Seed: the five system categories, a starter template library, and the first admin.
 *
 *   ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:seed
 *
 * - Idempotent: categories are upserted; templates are created only if their slug
 *   does not exist yet, so admin edits are never overwritten.
 * - Templates migrated from the old card-based system (no sections yet) get the
 *   starter website structure of their category.
 * - Admin credentials come only from environment variables (nothing hard-coded),
 *   must satisfy the password policy, and an existing CUSTOMER is never promoted.
 * - SEED_DEMO_ACCOUNTS=true also creates a demo admin + demo customer (see below).
 */
import { config } from 'dotenv';
config({ quiet: true });
import { Prisma, PrismaClient, Role, TemplateStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { ARGON2_OPTIONS } from '../src/common/utils/argon2-options';
import { PASSWORD_MESSAGE, PASSWORD_REGEX } from '../src/common/utils/password-policy';
import { DEFAULT_THEME, SiteTheme } from '../src/site/site.constants';
import { normaliseTemplateSettings } from '../src/site/site-validation';
import { DESIGN_KITS, starterKitFor } from '../src/site/starter-kits';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const CATEGORIES = [
  { slug: 'wedding', name: 'Wedding', description: 'Ceremonies, receptions and homecomings', sortOrder: 1, display: { accent: '#B8894D', icon: 'rings', tagline: 'Begin your forever' } },
  { slug: 'birthday', name: 'Birthday', description: 'Kids parties, milestones and surprise birthdays', sortOrder: 2, display: { accent: '#E0607E', icon: 'cake', tagline: 'Make a wish' } },
  { slug: 'engagement', name: 'Engagement', description: 'Proposals and engagement celebrations', sortOrder: 3, display: { accent: '#C98D91', icon: 'ring', tagline: 'She said yes' } },
  { slug: 'anniversary', name: 'Anniversary', description: 'Silver, golden and milestone anniversaries', sortOrder: 4, display: { accent: '#9C7F57', icon: 'heart', tagline: 'Years of love' } },
  { slug: 'corporate', name: 'Corporate', description: 'Conferences, launches, galas and award nights', sortOrder: 5, display: { accent: '#2F5D8A', icon: 'briefcase', tagline: 'Events that mean business' } },
];

type Seed = {
  slug: string; name: string; category: string; style: string; description: string;
  theme: Partial<SiteTheme>;
  settings?: { customer?: Partial<{ colors: boolean; fonts: boolean; sections: boolean }>; rsvp?: Record<string, unknown> };
  disable?: string[];
  /** Sample content for this template's previews, over its kit's sample */
  sample?: Record<string, unknown>;
};

const TEMPLATES: Seed[] = [
  // ------------------------------------------------------------------ wedding
  { slug: 'eternal-vows', name: 'Eternal Vows', category: 'wedding', style: 'Realistic 3D & Anime Portrait Wedding',
    description: 'Interactive Three.js crystal & gold-ring pavilion, GSAP scroll choreography, Lenis smooth scroll, Lottie wax-seal envelope, tsParticles sakura petals, and automatic anime-style couple portraits.',
    theme: { preset: 'eternal-vows', darkMode: true, primary: '#F5E6CC', accent: '#E5A9B4', background: '#0E0B14', surface: '#181322', text: '#F7EFE6', headingFont: 'Cormorant Garamond', bodyFont: 'Montserrat', decoration: 'florals', heroLayout: 'fullbleed', opening: 'envelope', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: true, fonts: false }, rsvp: { collectDietary: true, maxPartySize: 10 } } },
  { slug: 'elegant-bloom', name: 'Elegant Bloom', category: 'wedding', style: 'Nikkah Ceremony · 3D Floral',
    description: 'Sheer curtains part on a dusk mosque skyline; an ivory arch card with blush roses rises in 3D, brass lanterns swing and petals drift.',
    theme: { preset: 'nikkah-bloom', primary: '#B4687A', accent: '#C29A4B', background: '#FBF6EE', surface: '#FFFDF8', text: '#5A4434', headingFont: 'Great Vibes', bodyFont: 'Cormorant Garamond', decoration: 'florals', heroLayout: 'arch', opening: 'curtain', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: false, fonts: false }, rsvp: { collectDietary: true, maxPartySize: 10 } } },
  { slug: 'thirumanam', name: 'Thirumanam', category: 'wedding', style: 'Tamil Hindu Wedding · 3D',
    description: 'A Vanakkam welcome card parts temple gates to reveal an ivory and gold Tamil wedding invitation, with swaying toran, Ganesha, brass lamps, Muhurtham and reception details.',
    theme: { preset: 'thirumanam', primary: '#8E2A1C', accent: '#B8862B', background: '#FBF6EA', surface: '#FFFDF6', text: '#3B2A1A', headingFont: 'Cinzel', bodyFont: 'Cormorant Garamond', decoration: 'gold-frame', heroLayout: 'arch', opening: 'gate', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: false, fonts: false }, rsvp: { allowOpenRsvp: false, collectAttendingCount: true, collectMessage: true, collectDietary: true, maxPartySize: 6 } } },
  { slug: 'seaside-promise', name: 'Seaside Promise', category: 'wedding', style: 'Luxury 3D Beach Wedding',
    description: 'A 3D sunset beach with rolling waves, a floral arch and lanterns, opened from an ivory envelope with a gold wax seal.',
    theme: { preset: 'seaside-promise', primary: '#0E4A55', accent: '#D4AF6A', background: '#FBF7F0', surface: '#FFFFFF', text: '#1F3B40', headingFont: 'Great Vibes', bodyFont: 'Montserrat', decoration: 'waves', heroLayout: 'fullbleed', opening: 'envelope', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: true, fonts: false }, rsvp: { collectDietary: true, maxPartySize: 8 } } },
  { slug: 'midnight-luxe', name: 'Midnight Luxe', category: 'wedding', style: 'Luxury Wedding',
    description: 'Champagne gold on midnight, starlight sparkle and a 3D envelope.',
    theme: { preset: 'luxury', darkMode: true, primary: '#E8D3A2', accent: '#C9A55C', background: '#0F1115', surface: '#171A21', text: '#EDE6D6', headingFont: 'Playfair Display', bodyFont: 'Montserrat', decoration: 'stars', heroLayout: 'arch', opening: 'envelope', animation: 'rich', effects3d: true } },
  { slug: 'nikah-wedding', name: 'Nikah · Emerald & Gold', category: 'wedding', style: 'Islamic Wedding · Nikah & Walima',
    description: 'Emerald and gold with a mihrab arch, Quran verse, lanterns and arched doors that open. Built for Mehndi, Nikah and Walima.',
    theme: { preset: 'nikah', primary: '#0E3B31', accent: '#C9A14A', background: '#FBF8F1', surface: '#FFFFFF', text: '#1D2A26', headingFont: 'Cormorant Garamond', bodyFont: 'DM Sans', decoration: 'geometric', heroLayout: 'arch', opening: 'gate', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: true, fonts: false }, rsvp: { collectDietary: true, maxPartySize: 10 } } },
  { slug: 'noor-e-nikah', name: 'Noor-e-Nikah · Emerald & Champagne', category: 'wedding', style: 'Photo-led Islamic Wedding · Nikah & Walima',
    description: 'A warm, photo-led Nikah invitation in royal emerald, champagne gold and pearl ivory. Features an envelope opening, couple story, Mehndi, Nikah and Walima programme, venue, gallery, guest notes and RSVP. Preview images are AI-generated concepts and are replaceable.',
    theme: { preset: 'noor-e-nikah', primary: '#12483C', accent: '#C9A45C', background: '#F8F5EC', surface: '#FFFEFA', text: '#24362F', headingFont: 'Cormorant Garamond', bodyFont: 'DM Sans', decoration: 'geometric', heroLayout: 'arch', opening: 'envelope', animation: 'subtle', radius: 'soft', effects3d: true },
    settings: { customer: { colors: true, fonts: false }, rsvp: { collectDietary: true, collectMessage: true, collectAttendingCount: true, maxPartySize: 10 } },
    sample: { title: 'Hana & Zayd’s Nikah' } },
  { slug: 'romantic-rose', name: 'Romantic Rose', category: 'wedding', style: 'Romantic Wedding',
    description: 'Script lettering, rose tones and floating hearts.',
    theme: { preset: 'romantic', primary: '#8E2F45', accent: '#E7A1B0', background: '#FFF5F6', surface: '#FFFFFF', text: '#4D2630', headingFont: 'Great Vibes', bodyFont: 'Lora', decoration: 'hearts', heroLayout: 'arch', opening: 'envelope', animation: 'rich' } },

  // ----------------------------------------------------------------- birthday
  { slug: 'pastel-party', name: 'Pastel Party', category: 'birthday', style: 'Kids & Teens · 3D Cake',
    description: 'Pink and lilac with a 3D cake to blow out, balloons, a polaroid wall and confetti, for kids and teens.',
    theme: { preset: 'birthday-bash', primary: '#E86A9E', accent: '#A98BE0', background: '#FFF6FA', surface: '#FFFFFF', text: '#4A2E4F', headingFont: 'Fredoka', bodyFont: 'Nunito', decoration: 'balloons', heroLayout: 'centered', opening: 'envelope', animation: 'rich', radius: 'round', effects3d: true },
    settings: { customer: { colors: false, fonts: false }, rsvp: { allowOpenRsvp: false, collectAttendingCount: true, collectMessage: true, collectDietary: true, maxPartySize: 6 } },
    sample: { celebrantName: 'Amaya', age: 10, partyTheme: 'Pastel picnic', hostNames: 'Amma & Thaththa', venue: 'Sunshine Garden Café', venueAddress: '24 Flower Road, Colombo 07', dressCode: 'Pastels & party hats',
      letter: 'Ten whole years of giggles, cartwheels and bedtime stories! Amaya would love you to come and celebrate with cake, games and a little bit of magic.' } },
  { slug: 'sweet-eighteen', name: 'Midnight Neon', category: 'birthday', style: '18th & 21st · Night Party',
    description: 'A dark, glowing night-party look with a neon 3D cake, flip countdown and a spinning record, for 18th and 21st birthdays.',
    theme: { preset: 'birthday-bash', darkMode: true, primary: '#FF3DA5', accent: '#22E3FF', background: '#0B0716', surface: '#160F2A', text: '#F3EEFF', headingFont: 'Space Grotesk', bodyFont: 'Poppins', decoration: 'stars', heroLayout: 'fullbleed', opening: 'envelope', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: false, fonts: false }, rsvp: { allowOpenRsvp: false, collectAttendingCount: true, collectMessage: true, collectDietary: true, maxPartySize: 6 } }, },
  { slug: 'golden-milestone', name: 'Golden Milestone', category: 'birthday', style: '30th · 50th · 60th · Elegant',
    description: 'Ivory, gold and green with a tiered 3D cake, a handwritten letter and a polaroid wall, for 30th, 50th and 60th birthdays.',
    theme: { preset: 'birthday-bash', primary: '#2F5D4A', accent: '#C9A24A', background: '#FBF7EE', surface: '#FFFDF7', text: '#2E2A22', headingFont: 'Playfair Display', bodyFont: 'Lora', decoration: 'leaves', heroLayout: 'centered', opening: 'envelope', animation: 'subtle', radius: 'soft', effects3d: true },
    settings: { customer: { colors: false, fonts: false }, rsvp: { allowOpenRsvp: false, collectAttendingCount: true, collectMessage: true, collectDietary: true, maxPartySize: 6 } },
    sample: { celebrantName: 'Malini', age: 60, partyTheme: 'Garden dinner', hostNames: 'Nimal, Dilini & Kasun', venue: 'The Lakehouse Terrace', venueAddress: '5 Lake Drive, Kandy', dressCode: 'Garden formal',
      dressCodeNote: 'Soft colours, comfortable shoes for the lawn.',
      letter: 'Sixty years of kindness, wisdom and the best kitchen in the family. Please join us for an evening of dinner, music and stories as we celebrate the woman who holds us all together.',
      wishes: [{ title: 'Priya', description: 'To sixty more years of laughter, Aunty!' }, { title: 'The Pereras', description: 'Wishing you health and happiness always.' }] } },

  // --------------------------------------------------------------- engagement
  { slug: 'zahra-rayyan-engagement', name: 'Zahra & Rayyan', category: 'engagement', style: 'Muslim Engagement · Mihrab & Lanterns',
    description: 'Carved ivory doors open onto a 3D mihrab with glowing lanterns, an unrolling invitation scroll, flip-card ceremonies and a golden lantern finale.',
    theme: { preset: 'muslim-engagement', primary: '#4D6640', accent: '#B8913F', background: '#F7EFE2', surface: '#FBF7EE', text: '#3E2C14', headingFont: 'Cormorant Garamond', bodyFont: 'Cormorant Garamond', decoration: 'geometric', heroLayout: 'arch', opening: 'gate', animation: 'rich', radius: 'soft', effects3d: true },
    settings: { customer: { colors: false, fonts: false }, rsvp: { collectDietary: false, maxPartySize: 10 } } },
  { slug: 'velvet-promise', name: 'Velvet Promise', category: 'engagement', style: 'Luxury Engagement',
    description: 'Velvet plum, gold frames and gates that open to your story.',
    theme: { preset: 'luxury', darkMode: true, primary: '#E9C46A', accent: '#B5838D', background: '#1B1020', surface: '#26172C', text: '#F4E9F0', headingFont: 'Cormorant Garamond', bodyFont: 'Montserrat', decoration: 'gold-frame', heroLayout: 'framed', opening: 'gate', animation: 'rich', effects3d: true } },

  // -------------------------------------------------------------- anniversary
  { slug: 'silver-jubilee', name: 'Silver Jubilee', category: 'anniversary', style: 'Silver Anniversary',
    description: 'Twenty-five years in cool silver with starlight details.',
    theme: { preset: 'silver', primary: '#4A5568', accent: '#A0AEC0', background: '#F7F9FB', surface: '#FFFFFF', text: '#2D3748', headingFont: 'Cinzel', bodyFont: 'Lora', decoration: 'stars', heroLayout: 'framed', opening: 'envelope', animation: 'subtle' } },
  { slug: 'golden-years', name: 'Golden Years', category: 'anniversary', style: 'Golden Anniversary',
    description: 'Fifty golden years, framed in warm gold and ivory.',
    theme: { preset: 'golden', primary: '#7A5C1E', accent: '#D4AF37', background: '#FFFBF0', surface: '#FFFFFF', text: '#4A3A1A', headingFont: 'Playfair Display', bodyFont: 'Cormorant Garamond', decoration: 'gold-frame', heroLayout: 'arch', opening: 'gate', animation: 'rich' } },
  { slug: 'timeless-love', name: 'Timeless Love', category: 'anniversary', style: 'Romantic Anniversary',
    description: 'Trailing leaves and soft script for a heartfelt milestone.',
    theme: { preset: 'romantic', primary: '#6D2E46', accent: '#D5B9B2', background: '#FCF8F6', surface: '#FFFFFF', text: '#46262F', headingFont: 'Great Vibes', bodyFont: 'Lora', decoration: 'leaves', heroLayout: 'centered', opening: 'fade', animation: 'subtle' } },

  // ---------------------------------------------------------------- corporate
  { slug: 'summit-conference', name: 'Summit', category: 'corporate', style: 'Conference',
    description: 'Clean, confident layout with agenda, speakers and registration.',
    theme: { preset: 'corporate', primary: '#0F2A4A', accent: '#2F80ED', background: '#F5F7FA', surface: '#FFFFFF', text: '#1B2A3A', headingFont: 'Space Grotesk', bodyFont: 'Inter', decoration: 'geometric', heroLayout: 'split', opening: 'fade', animation: 'subtle', effects3d: true },
    settings: { customer: { fonts: false }, rsvp: { maxPartySize: 2, collectDietary: true } } },
  { slug: 'corporate-elegance', name: 'Corporate Elegance', category: 'corporate', style: 'Premium 3D Corporate Event',
    description: 'A midnight-navy experience with a cinematic 3D event stage, live countdown, agenda, speakers, gallery and sponsor showcase.',
    theme: { preset: 'corporate-elegance', primary: '#C8A96B', accent: '#E8EDF5', background: '#080D18', surface: '#101B32', text: '#E8EDF5', headingFont: 'Space Grotesk', bodyFont: 'Inter', decoration: 'geometric', heroLayout: 'fullbleed', opening: 'none', animation: 'subtle', radius: 'soft', effects3d: true, darkMode: true },
    settings: { customer: { colors: true, fonts: true, sections: true }, rsvp: { maxPartySize: 2, collectAttendingCount: true, collectDietary: true, collectMessage: true } } },
  { slug: 'launch-night', name: 'Launch Night', category: 'corporate', style: 'Product Launch',
    description: 'Electric violet on black with a full-bleed hero and 3D depth.',
    theme: { preset: 'tech', darkMode: true, primary: '#7C5CFF', accent: '#22D3EE', background: '#0A0A12', surface: '#131322', text: '#E6E6F0', headingFont: 'Space Grotesk', bodyFont: 'Inter', decoration: 'stars', heroLayout: 'fullbleed', opening: 'curtain', animation: 'rich', effects3d: true },
    settings: { rsvp: { maxPartySize: 2 } } },
];

const json = (v: unknown) => v as Prisma.InputJsonValue;

function structureFor(categorySlug: string | null | undefined, disable: string[] = [], preset?: string, sample?: Record<string, unknown>) {
  const kit = starterKitFor(categorySlug, preset);
  return {
    sampleData: json({ ...kit.sample, ...sample }),
    sections: {
      create: kit.sections.map((s, i) => ({
        type: s.type, title: s.title ?? null, subtitle: s.subtitle ?? null, body: s.body ?? null,
        isEnabled: disable.includes(s.type) ? false : (s.isEnabled ?? true), customerCanHide: s.customerCanHide ?? false, sortOrder: i,
        config: json(s.config ?? {}), style: json(s.style ?? {}),
      })),
    },
    fields: {
      create: kit.fields.map((f, i) => ({
        key: f.key, label: f.label, type: f.type, groupName: f.groupName ?? null, helpText: f.helpText ?? null, placeholder: f.placeholder ?? null,
        isRequired: f.isRequired ?? false, isEditable: f.isEditable ?? true, isVisible: f.isVisible ?? true,
        defaultValue: f.defaultValue === undefined ? Prisma.DbNull : json(f.defaultValue), validation: json(f.validation ?? {}), options: json(f.options ?? []), sortOrder: i,
      })),
    },
  };
}

/** Starting price to publish a website, per category (admins can change each template's price). */
const STARTER_PRICE: Record<string, number> = { wedding: 1499, engagement: 999, anniversary: 799, corporate: 1999, birthday: 499 };

async function seedCatalogue() {
  for (const { display, ...c } of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      create: { ...c, isSystem: true, isActive: true, display },
      update: { isSystem: true, isActive: true },
    });
  }

  let created = 0;
  for (const [i, t] of TEMPLATES.entries()) {
    if (await prisma.template.findUnique({ where: { slug: t.slug } })) continue;
    const cat = await prisma.category.findUniqueOrThrow({ where: { slug: t.category } });
    const settings = normaliseTemplateSettings({ customer: { ...t.settings?.customer }, rsvp: { ...t.settings?.rsvp } });
    await prisma.template.create({
      data: {
        slug: t.slug, name: t.name, description: t.description, style: t.style, categoryId: cat.id, sortOrder: i + 1, price: STARTER_PRICE[t.category] ?? 999,
        status: TemplateStatus.PUBLISHED, publishedAt: new Date(),
        theme: json({ ...DEFAULT_THEME, ...t.theme }), settings: json(settings),
        ...structureFor(t.category, t.disable, t.theme.preset, t.sample),
      },
    });
    created++;
  }

  // Seed templates that moved to a dedicated design (e.g. Seaside Promise → 3D design) are rebuilt,
  // but only if no admin has edited them and no customer has requested or used them.
  // SEED_REDESIGN=slug1,slug2 forces the move for templates that are already edited or in use.
  // Their customers' content is kept (the new design's fields are a superset), and colour
  // overrides chosen for the old design are cleared so the new palette shows as designed.
  const forced = new Set((process.env.SEED_REDESIGN ?? '').split(',').map((x) => x.trim()).filter(Boolean));
  let upgraded = 0;
  for (const t of TEMPLATES) {
    const preset = t.theme.preset;
    if (!preset || !DESIGN_KITS[preset]) continue;
    const existing = await prisma.template.findUnique({ where: { slug: t.slug }, include: { _count: { select: { invitations: true, requests: true } } } });
    if (!existing || (existing.theme as { preset?: string } | null)?.preset === preset) continue;
    const untouched = existing.updatedAt.getTime() === existing.createdAt.getTime();
    const force = forced.has(t.slug);
    if (!force && (!untouched || existing._count.invitations > 0 || existing._count.requests > 0)) {
      console.log(`• ${t.slug}: not upgraded to the ${preset} design (edited or in use). Run with SEED_REDESIGN=${t.slug} to move it and its ${existing._count.invitations} website(s).`);
      continue;
    }
    if (force) {
      const settings = normaliseTemplateSettings({ ...(existing.settings as object), customer: { ...(existing.settings as { customer?: object } | null)?.customer, ...t.settings?.customer }, rsvp: { ...(existing.settings as { rsvp?: object } | null)?.rsvp, ...t.settings?.rsvp } });
      const reset = await prisma.$transaction(async (tx) => {
        await tx.templateSection.deleteMany({ where: { templateId: existing.id } });
        await tx.templateField.deleteMany({ where: { templateId: existing.id } });
        await tx.template.update({
          where: { id: existing.id },
          data: { style: t.style, description: t.description, theme: json({ ...DEFAULT_THEME, ...t.theme }), settings: json(settings), ...structureFor(t.category, t.disable, preset, t.sample) },
        });
        return tx.invitation.updateMany({ where: { templateId: existing.id }, data: { theme: json({}) } });
      });
      console.log(`✔ ${t.slug}: moved to the ${preset} design (${existing._count.invitations} website(s) now use it; ${reset.count} colour override(s) cleared; name, price and content kept).`);
      upgraded++;
      continue;
    }
    const settings = normaliseTemplateSettings({ customer: { ...t.settings?.customer }, rsvp: { ...t.settings?.rsvp } });
    await prisma.$transaction([
      prisma.templateSection.deleteMany({ where: { templateId: existing.id } }),
      prisma.templateField.deleteMany({ where: { templateId: existing.id } }),
      prisma.template.update({
        where: { id: existing.id },
        data: { name: t.name, description: t.description, style: t.style, theme: json({ ...DEFAULT_THEME, ...t.theme }), settings: json(settings), ...structureFor(t.category, t.disable, preset, t.sample) },
      }),
    ]);
    // Keep the "untouched" marker so later design upgrades can still apply.
    await prisma.$executeRaw`UPDATE templates SET updated_at = created_at WHERE id = ${existing.id}::uuid`;
    upgraded++;
  }

  // Templates migrated from the old card designs: give them a full website structure.
  const legacy = await prisma.template.findMany({ where: { sections: { none: {} } }, include: { category: true } });
  for (const t of legacy) {
    const { sections, fields, sampleData } = structureFor(t.category?.slug, [], (t.theme as { preset?: string } | null)?.preset);
    await prisma.template.update({ where: { id: t.id }, data: { sections, fields, sampleData, theme: json({ ...DEFAULT_THEME, ...(t.theme as object) }) } });
  }

  console.log(`✔ Catalogue ready (${CATEGORIES.length} system categories, ${created} new templates, ${upgraded} moved to a new design, ${legacy.length} legacy templates upgraded)`);
}

async function seedAdmin() {
  const name = (process.env.ADMIN_NAME ?? 'Platform Admin').trim();
  const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? '';

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in the environment (.env) before seeding.');
  }
  if (!PASSWORD_REGEX.test(password)) throw new Error(`ADMIN_PASSWORD rejected: ${PASSWORD_MESSAGE}`);

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    if (existing.role !== Role.ADMIN) {
      throw new Error(`${email} already exists as a ${existing.role}; refusing to change its role.`);
    }
    if (process.env.ADMIN_RESET_PASSWORD === 'true') {
      await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash: await argon2.hash(password, ARGON2_OPTIONS), passwordChangedAt: new Date(), isActive: true },
      });
      await prisma.session.updateMany({ where: { userId: existing.id, revokedAt: null }, data: { revokedAt: new Date(), revokedReason: 'admin_reseed' } });
      console.log(`✔ Admin password reset for ${email}`);
    } else {
      console.log(`• Admin ${email} already exists — unchanged.`);
    }
    return;
  }

  await prisma.user.create({
    data: { name, email, passwordHash: await argon2.hash(password, ARGON2_OPTIONS), role: Role.ADMIN, emailVerified: true, emailVerifiedAt: new Date() },
  });
  console.log(`✔ Admin account created for ${email}`);
}

/**
 * Optional demo logins (SEED_DEMO_ACCOUNTS=true): one ADMIN and one CUSTOMER with
 * known credentials, for portfolio/demo deployments. Their passwords are reset and
 * the accounts re-enabled on every seed so a visitor can never lock the demo out.
 * The frontend shows matching one-click buttons when VITE_DEMO_LOGIN=true.
 */
const DEMO_DEFAULTS = {
  admin: { name: 'Demo Admin', email: 'demo-admin@inviteaura.app', password: 'DemoAdmin2026' },
  customer: { name: 'Demo Customer', email: 'demo-customer@inviteaura.app', password: 'DemoCustomer2026' },
};

async function seedDemoAccount(role: Role, fallback: { name: string; email: string; password: string }) {
  const prefix = role === Role.ADMIN ? 'DEMO_ADMIN' : 'DEMO_CUSTOMER';
  const name = (process.env[`${prefix}_NAME`] ?? fallback.name).trim();
  const email = (process.env[`${prefix}_EMAIL`] || fallback.email).trim().toLowerCase();
  const password = process.env[`${prefix}_PASSWORD`] || fallback.password;
  if (!PASSWORD_REGEX.test(password)) throw new Error(`${prefix}_PASSWORD rejected: ${PASSWORD_MESSAGE}`);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.role !== role) {
    throw new Error(`${email} already exists as a ${existing.role}; refusing to reuse it as a demo ${role}.`);
  }
  const passwordHash = await argon2.hash(password, ARGON2_OPTIONS);
  const verified = { emailVerified: true, emailVerifiedAt: new Date(), isActive: true };
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { name, passwordHash, passwordChangedAt: new Date(), ...verified } });
    console.log(`✔ Demo ${role.toLowerCase()} refreshed: ${email}`);
  } else {
    await prisma.user.create({ data: { name, email, passwordHash, role, ...verified } });
    console.log(`✔ Demo ${role.toLowerCase()} created: ${email}`);
  }
}

async function main() {
  await seedCatalogue();
  if (process.env.SEED_DEMO_ACCOUNTS === 'true') {
    await seedDemoAccount(Role.ADMIN, DEMO_DEFAULTS.admin);
    await seedDemoAccount(Role.CUSTOMER, DEMO_DEFAULTS.customer);
  }
  if (process.env.SEED_SKIP_ADMIN === 'true') return;
  await seedAdmin();
}

main()
  .catch((e) => {
    console.error(`✖ Seed failed: ${e.message}`);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
