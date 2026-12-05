import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { Logo } from '../components/ui/Logo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Icon, MoreIcons } from '../components/ui/Icons';
import { buttonClasses } from '../components/ui/Button';
import { CountUp, EASE_OUT } from '../components/ui/Motion';
import { useAuth } from '../auth/hooks/useAuth';
import { homeFor } from '../utils/roles';
import { customerApi } from '../services/api/domain';
import { useFetch } from '../utils/useFetch';
import { BrowserMockup, PhoneMockup, SLIDES } from '../auth/components/AuthShowcase';
import { FlipWords, FloatingPhone, Magnetic, Marquee, Particles, ScrollProgress, TemplateCarousel3D, usePointer } from './home/effects';

/* ------------------------------------------------------------------
   Public home page ("/"): what people see before they sign in.
   Warm "wedding card" style (global theme tokens), live template counts,
   and gentle motion from ./home/effects.
   ------------------------------------------------------------------ */

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const NAV = [
  { href: '#templates', label: 'Templates' },
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it Works' },
  { href: '#faq', label: 'FAQ' },
];

const TRUST: { icon: IconType; text: string }[] = [
  { icon: MoreIcons.Eye, text: 'Free live preview' },
  { icon: MoreIcons.Edit, text: 'Edit free, pay only to publish' },
  { icon: Icon.Check, text: 'Built-in RSVP tracking' },
];

const MARQUEE = ['Weddings', 'Engagements', 'Birthdays', 'Anniversaries', 'Corporate events', 'Free live preview', 'Live editor', 'Online RSVPs', 'Personal guest links'];

const FEATURES: { icon: IconType; title: string; text: string }[] = [
  { icon: Icon.Template, title: 'Beautiful templates', text: 'Professionally designed invitation websites for five kinds of celebration, each with its own look.' },
  { icon: MoreIcons.Edit, title: 'Easy personalisation', text: 'Add your names, date, venue, story and photos, and watch your website update live as you type.' },
  { icon: Icon.Check, title: 'Online RSVPs', text: 'Guests reply in seconds from any phone, including party size, dietary needs and a personal message.' },
  { icon: Icon.Guests, title: 'Guest management', text: 'Import your guest list, group guests, and see who has opened, replied or still needs a reminder.' },
  { icon: MoreIcons.Link, title: 'Personal guest links', text: 'Send every guest their own secure link so their RSVP is matched to them automatically.' },
  { icon: Icon.Chart, title: 'RSVP analytics', text: 'Live totals, response rates and expected attendance, so planning catering and seating is simple.' },
];

const STEPS = [
  { title: 'Preview for free', text: 'Open any template as a real website on desktop, tablet or mobile. No account needed.' },
  { title: 'Customize your design', text: 'Click Customize design and add your names, story, photos and schedule in the live editor.' },
  { title: 'Pay once & publish', text: 'Editing is free. Pay the template’s one-time price when you’re ready to go live.' },
  { title: 'Share & track RSVPs', text: 'Send your link or personal guest links and follow every reply from your dashboard.' },
];

const FAQS = [
  { q: 'Which events can I create invitations for?', a: 'Weddings, birthdays, engagements, anniversaries and corporate events. Each category has its own set of templates.' },
  { q: 'Do my guests need an account to RSVP?', a: 'No. Guests open your invitation website and reply directly. Personal guest links fill in their details for them.' },
  { q: 'Can I change my invitation after publishing?', a: 'Yes. Edit your text, photos and schedule at any time; the live website updates as soon as you save.' },
  { q: 'How much does it cost?', a: 'Previewing and editing are free. Each template shows a one-time price that you pay only when you publish your website. Later edits are free.' },
  { q: 'Can I try a template before signing up?', a: 'Yes. Every template has a free live preview. Create an account only when you are ready to customise it.' },
  { q: 'Does it work on phones?', a: 'Yes. Every invitation website is fully responsive and looks great on phones, tablets and desktops.' },
];

/* ------------------------------ helpers ------------------------------ */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: EASE_OUT, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Gold hairline with a small diamond, like the divider on a printed invitation. */
function Ornament({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center justify-center gap-3 text-gold ${className}`} aria-hidden="true">
      <span className="h-px w-12 bg-gradient-to-r from-transparent to-gold/70" />
      <svg viewBox="0 0 12 12" className="h-2.5 w-2.5"><path d="M6 0 12 6 6 12 0 6Z" fill="currentColor" /></svg>
      <span className="h-px w-12 bg-gradient-to-l from-transparent to-gold/70" />
    </span>
  );
}

/** Serif heading with an italic accent word, e.g. "Our <em>Events</em>". */
function SectionHeading({ eyebrow, title, accent, text }: { eyebrow: string; title: string; accent?: string; text?: string }) {
  return (
    <Reveal className="mx-auto max-w-3xl text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-dark">{eyebrow}</p>
      <h2 className="mt-3 font-heading text-3xl font-medium text-cocoa sm:text-[2.6rem] sm:leading-tight">
        {title}{accent && <> <em className="text-brand">{accent}</em></>}
      </h2>
      <Ornament className="mt-4" />
      {text && <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted">{text}</p>}
    </Reveal>
  );
}

/* ------------------------------ header ------------------------------ */

function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const actions = user ? (
    <Link to={homeFor(user.role)} className={buttonClasses('primary', false, 'h-11')}>
      Go to dashboard
    </Link>
  ) : (
    <>
      <Link to="/login" className="px-3 py-2 text-sm font-semibold text-cocoa transition-colors hover:text-brand">
        Log in
      </Link>
      <Magnetic strength={0.2}>
        <Link to="/register" className={buttonClasses('primary', false, 'h-11')}>
          Create your invite
        </Link>
      </Magnetic>
    </>
  );

  return (
    <motion.header
      initial={{ y: -80 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: EASE_OUT }}
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${scrolled || open ? 'border-beige bg-ivory/85 shadow-soft backdrop-blur-md' : 'border-transparent bg-transparent'}`}
    >
      <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" aria-label="InviteAura home">
          <Logo size="sm" />
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="group relative text-sm text-cocoa-light transition-colors hover:text-brand">
              {n.label}
              <span className="absolute -bottom-1 left-0 h-0.5 w-full origin-left scale-x-0 rounded-full bg-brand transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {actions}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setOpen((o) => !o)}
            className="rounded-lg p-2 text-cocoa hover:bg-beige/50"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            {open ? <Icon.Close /> : <Icon.Menu />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="overflow-hidden border-t border-beige md:hidden"
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            <nav className="flex flex-col gap-1 px-5 py-4" aria-label="Mobile">
              {NAV.map((n, i) => (
                <motion.a
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm text-cocoa hover:bg-beige/50"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                >
                  {n.label}
                </motion.a>
              ))}
              <div className="mt-3 flex items-center gap-2 border-t border-beige pt-4">{actions}</div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

/* ------------------------------ hero ------------------------------ */

function Hero() {
  const wedding = SLIDES[0];
  const { mx, my } = usePointer();

  // cursor spotlight that follows the pointer across the hero
  const sx = useMotionValue(-1000);
  const sy = useMotionValue(-1000);
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${sx}px ${sy}px, color-mix(in srgb, var(--color-brand) 13%, transparent), transparent 65%)`;

  // the product preview: tilted back in 3D, stands up as you scroll, and follows the pointer
  const stageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ['start end', 'center center'] });
  const scrollTilt = useSpring(useTransform(scrollYProgress, [0, 1], [32, 0]), { stiffness: 80, damping: 20 });
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1]);
  const pointerTiltX = useTransform(my, [-0.5, 0.5], [7, -7]);
  const rotateX = useTransform(() => scrollTilt.get() + pointerTiltX.get());
  const rotateY = useTransform(mx, [-0.5, 0.5], [-10, 10]);

  return (
    <section
      className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-gold)_16%,transparent),transparent_60%)]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        sx.set(e.clientX - r.left);
        sy.set(e.clientY - r.top);
      }}
    >
      <motion.div className="pointer-events-none absolute inset-0" style={{ background: spotlight }} aria-hidden="true" />
      <div className="pointer-events-none absolute left-1/2 top-[-20%] h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-gold/15 blur-3xl motion-safe:animate-aura-pulse" aria-hidden="true" />
      <Particles />

      {/* floating 3D phones either side of the heading (large screens) */}
      <FloatingPhone slideIndex={1} mx={mx} my={my} depth={40} rotate={{ y: 28, z: -8 }} className="left-[3%] top-24" delay={0.3} />
      <FloatingPhone slideIndex={2} mx={mx} my={my} depth={-30} rotate={{ y: -28, z: 8 }} className="right-[3%] top-40" delay={0.5} />

      <div className="relative mx-auto max-w-4xl px-5 pb-14 pt-16 text-center sm:px-8 sm:pt-24">
        <motion.span
          className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-surface/80 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-dark shadow-soft backdrop-blur"
          initial={{ opacity: 0, y: -10, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
          </span>
          Invitation websites with built-in RSVPs
        </motion.span>

        <h1 className="mt-7 font-heading text-[2.6rem] font-medium leading-[1.08] text-cocoa sm:text-7xl">
          <FlipWords text="Every celebration." delay={0.1} />{' '}
          <FlipWords text="Beautifully invited." delay={0.35} className="italic text-brand" />
        </h1>
        <Ornament className="mt-6" />
        <motion.p
          className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.6 }}
        >
          Pick a template, preview it as a real website for free, and make it yours in the live editor. Guests open one
          link and RSVP from any phone — for weddings, engagements, birthdays, anniversaries and corporate events.
        </motion.p>
        <motion.div
          className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.75 }}
        >
          <Magnetic>
            <Link to="/templates" className={buttonClasses('primary', false, 'group relative h-13 overflow-hidden px-8 text-sm uppercase tracking-[0.15em]')}>
              <span className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-white/25 motion-safe:animate-shimmer" aria-hidden="true" />
              Browse templates <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </Magnetic>
          <Magnetic>
            <a href="#how-it-works" className={buttonClasses('secondary', false, 'h-13 border border-gold/60 bg-transparent px-8 text-sm uppercase tracking-[0.15em] text-brand hover:border-brand hover:bg-surface')}>
              See how it works
            </a>
          </Magnetic>
        </motion.div>
        <motion.ul
          className="mt-10 flex flex-col items-center justify-center gap-3 text-sm text-muted sm:flex-row sm:gap-0"
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.12, delayChildren: 0.9 } } }}
        >
          {TRUST.map(({ icon: TIcon, text }, i) => (
            <motion.li key={text} className="flex items-center gap-2" variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}>
              {i > 0 && <span className="mx-5 hidden h-1 w-1 rounded-full bg-beige-dark sm:inline-block" aria-hidden="true" />}
              <TIcon className="h-4 w-4 text-gold" />
              {text}
            </motion.li>
          ))}
        </motion.ul>
      </div>

      {/* 3D product preview */}
      <div ref={stageRef} className="relative mx-auto max-w-3xl px-5 pb-24 sm:px-8" style={{ perspective: 1400 }}>
        <motion.div
          className="rounded-[28px] p-6 shadow-[0_50px_100px_-30px_rgba(74,26,8,0.55)] sm:p-10"
          style={{ background: 'linear-gradient(135deg, #5e2009, #7b2d0e 45%, #9a4a24)', rotateX, rotateY, scale, transformStyle: 'preserve-3d' }}
        >
          <div className="relative mx-auto max-w-[560px] pb-4 pr-6 sm:pr-14" style={{ transformStyle: 'preserve-3d' }}>
            <motion.div style={{ z: 30 }}>
              <BrowserMockup slide={wedding} />
            </motion.div>
            <motion.div className="absolute -bottom-6 right-0 hidden sm:block" style={{ z: 110 }}>
              <div className="motion-safe:animate-float">
                <PhoneMockup slide={wedding} className="h-[230px] w-[112px]" />
              </div>
            </motion.div>
            {/* floating RSVP toast, popped out in front */}
            <motion.div
              className="absolute -left-4 top-1/3 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#2f3542] shadow-lift sm:flex"
              style={{ z: 150 }}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6, duration: 0.6, ease: EASE_OUT }}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4e7d52] text-white"><Icon.Check className="h-3.5 w-3.5" /></span>
              Kasun replied: Attending (2)
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------ sections ------------------------------ */

function Stats() {
  const templates = useFetch(() => customerApi.templates());
  const cats = useFetch(() => customerApi.categories());
  const stats = [
    { value: String(cats.data?.length ?? 5), label: 'Event categories' },
    { value: String(templates.data?.length ?? 20), label: 'Ready-made templates' },
    { value: '15', label: 'Website section types' },
    { value: '100%', label: 'Mobile friendly' },
  ];
  return (
    <section className="py-16">
      <div className="mx-auto grid max-w-5xl grid-cols-2 gap-y-10 px-5 sm:px-8 md:grid-cols-4 md:divide-x md:divide-beige">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 0.08} className="text-center">
            <p className="font-heading text-4xl font-medium text-brand sm:text-5xl"><CountUp key={s.value} value={s.value} /></p>
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">{s.label}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Templates() {
  const [active, setActive] = useState(0);
  const slide = SLIDES[active];
  return (
    <section id="templates" className="relative scroll-mt-20 overflow-hidden bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Templates"
          title="An invitation website for every"
          accent="occasion"
          text="Drag to spin or pick a category. Every design opens as a real website you can preview for free."
        />
        <Reveal className="mt-10">
          <TemplateCarousel3D onActiveChange={setActive} />
        </Reveal>
        <div className="mx-auto mt-8 min-h-[120px] max-w-xl text-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.key}
              initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
              transition={{ duration: 0.35 }}
            >
              <h3 className="font-heading text-2xl font-medium italic text-cocoa">{slide.label}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{slide.blurb}</p>
              <Link to="/templates" className={buttonClasses('primary', false, 'mt-5 h-11 px-7 text-xs uppercase tracking-[0.18em]')}>
                Preview templates <span aria-hidden="true">→</span>
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Features"
          title="Everything you need, in"
          accent="one place"
          text="From the first invitation to the final headcount, InviteAura keeps your event organised."
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: FIcon, title, text }, i) => (
            <Reveal key={title} delay={(i % 3) * 0.08} className="h-full">
              <div className="group relative h-full overflow-hidden rounded-2xl border border-beige bg-surface p-7 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-lift">
                <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-gold via-brand to-gold transition-transform duration-500 group-hover:scale-x-100" aria-hidden="true" />
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-ivory text-brand transition-colors duration-300 group-hover:bg-brand group-hover:text-on-brand">
                  <FIcon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-medium text-cocoa">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 55%'] });
  const line = useSpring(scrollYProgress, { stiffness: 90, damping: 25 });
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-surface py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow="How it works" title="From preview to RSVPs in" accent="four steps" />
        <ol ref={ref} className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* gold line that draws itself as you scroll (desktop) */}
          <div className="pointer-events-none absolute left-[12%] right-[12%] top-[52px] hidden h-px bg-beige-dark lg:block" aria-hidden="true">
            <motion.div className="h-full origin-left bg-gold" style={{ scaleX: line }} />
          </div>
          {STEPS.map((s, i) => (
            <motion.li
              key={s.title}
              className="relative h-full rounded-2xl border border-beige bg-ivory p-7 text-center transition-transform duration-300 hover:-translate-y-1"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.6, ease: EASE_OUT, delay: i * 0.1 }}
            >
                <span className="relative z-10 mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-gold bg-surface font-heading text-lg italic text-brand shadow-[0_0_0_6px_var(--color-ivory)]">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-heading text-xl font-medium text-cocoa">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
            </motion.li>
          ))}
        </ol>
        <Reveal className="mt-10 text-center">
          <Link to="/templates" className={buttonClasses('primary', false, 'h-12 px-8 text-xs uppercase tracking-[0.18em]')}>Start with a template →</Link>
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <SectionHeading eyebrow="FAQ" title="Questions," accent="answered" />
        <div className="mt-10 space-y-3">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <Reveal key={f.q} delay={i * 0.05}>
                <div className={`rounded-2xl border bg-surface transition-all duration-300 ${isOpen ? 'border-gold/60 shadow-soft' : 'border-beige'}`}>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-heading text-lg text-cocoa"
                  >
                    {f.q}
                    <motion.span animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: 0.25 }} className="text-brand">
                      <Icon.Plus className="h-4 w-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: EASE_OUT }}
                        className="overflow-hidden"
                      >
                        <p className="px-6 pb-5 text-sm leading-relaxed text-muted">{f.a}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="px-5 pb-20 sm:px-8">
      <motion.div
        className="mx-auto max-w-6xl"
        initial={{ opacity: 0, scale: 0.92, rotateX: 20 }}
        whileInView={{ opacity: 1, scale: 1, rotateX: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.9, ease: EASE_OUT }}
        style={{ transformPerspective: 1200 }}
      >
        <motion.div
          className="relative overflow-hidden rounded-[28px] px-6 py-16 text-center text-white sm:px-12"
          style={{ background: 'linear-gradient(120deg, #4a1a08, #7b2d0e, #9a4a24, #5e2009)', backgroundSize: '300% 300%' }}
          animate={{ backgroundPosition: ['0% 50%', '100% 50%'] }}
          transition={{ duration: 10, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        >
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl motion-safe:animate-orb-drift" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-white/10 blur-3xl motion-safe:animate-orb-drift-slow" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-4 rounded-[22px] border border-[#d9b77a]/40" aria-hidden="true" />
          <p className="relative text-[11px] font-semibold uppercase tracking-[0.3em] text-[#e6c98f]">Your celebration awaits</p>
          <h2 className="relative mt-3 font-heading text-3xl font-medium sm:text-5xl">Ready to <em className="text-[#e6c98f]">invite</em> your guests?</h2>
          <Ornament className="relative mt-5 [&_*]:!text-[#e6c98f]" />
          <p className="relative mx-auto mt-4 max-w-xl text-white/80">Preview any template for free, customise it in minutes, and pay only when you publish.</p>
          <div className="relative mt-8">
            <Magnetic>
              <Link to="/templates" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#fffaf2] px-8 text-xs font-semibold uppercase tracking-[0.18em] text-[#7b2d0e] shadow-lift transition-transform hover:scale-[1.04]">
                Browse templates <span aria-hidden="true">→</span>
              </Link>
            </Magnetic>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-brand text-on-brand">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row sm:px-8">
        <Logo size="sm" animated={false} tone="light" />
        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-on-brand/75" aria-label="Footer">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="hover:text-on-brand">{n.label}</a>
          ))}
          <Link to="/templates" className="hover:text-on-brand">All templates</Link>
          <Link to="/login" className="hover:text-on-brand">Log in</Link>
        </nav>
        <p className="text-xs uppercase tracking-[0.15em] text-on-brand/60">© {new Date().getFullYear()} InviteAura</p>
      </div>

      {/* Credit: designed & developed by Neirah Tech */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-5 py-8 text-center sm:px-8">
          <p className="text-xs font-medium text-on-brand/80">Designed &amp; developed by</p>
          <a href="https://neirahtech.com" target="_blank" rel="noreferrer" aria-label="Neirah Tech website"
            className="inline-flex items-center justify-center rounded-2xl bg-white px-6 py-2.5 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:scale-95">
            <img src="/neirah-logo-footer.jpg" alt="Neirah Tech" width={570} height={362} loading="lazy" className="h-11 w-auto object-contain sm:h-12" />
          </a>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-on-brand/80">
            <a href="tel:+94760041594" className="transition-colors hover:text-[#e6c98f]">+94 76 004 1594</a>
            <span className="text-on-brand/50" aria-hidden="true">·</span>
            <a href="mailto:info@neirahtech.com" className="transition-colors hover:text-[#e6c98f]">info@neirahtech.com</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function HomePage() {
  return (
    // reducedMotion="user": people who ask their OS for less motion get a calm page
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh overflow-x-hidden bg-ivory text-cocoa">
        <ScrollProgress />
        <Header />
        <main>
          <Hero />
          <div className="py-6">
            <Marquee items={MARQUEE} />
          </div>
          <Stats />
          <Templates />
          <Features />
          <HowItWorks />
          <Faq />
          <CallToAction />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
