# InviteAura — Website-Template Invitation Platform

> *Every celebration begins with a beautiful story.*

InviteAura turns invitations into **real websites**. Admins build reusable invitation-website templates once. Anyone can open a **free live preview** of a template, and a customer clicks **Customize design** to get **their own independent copy** in the live editor. There is no request or approval step. That copy is published at a unique public address such as `/invite/ayesha-imran`, where guests open it and RSVP without an account.

It covers five predefined categories (**Wedding, Birthday, Engagement, Anniversary, Corporate**) and ships with **21 seeded templates**, each with its own visual identity.

| Portal | Who | What they do |
|---|---|---|
| **Admin** | Platform team | Template library and builder, template prices, payments and revenue, customers, events, invitations, guest overview, RSVP analytics, media library, settings |
| **Customer** | Hosts | Browse and live-preview templates, customise one into their own invitation website, manage guests, see RSVP analytics |
| **Public** | Guests | Open `/invite/<slug>` (optionally a personal `?g=` link), view the website, RSVP |

**Stack** (unchanged from the original project): React 19 + TypeScript + Tailwind v4 + React Router 7 + Framer Motion (Vite) · NestJS 11 REST API · PostgreSQL + Prisma 6 · JWT access tokens + rotating HTTP-only refresh cookies · Jest/Supertest, Vitest, Bruno.

---

## How it works (in one picture)

```
 Admin builds TEMPLATE (sections + field definitions + theme + sample data)   ← never changed by customers
          │ published
          ▼
 Anyone opens a free LIVE PREVIEW (/templates/<id>/preview, sample content)
          │ "Customize design" (sign in as a customer)
          ▼
 Customer gets their own EVENT + INVITATION copy, pre-filled with the sample content
 (own values, allowed colours/fonts, hidden sections, RSVP options)
          │ publish
          ▼
 Guests open /invite/<slug>  →  website rendered from TEMPLATE + this INVITATION's data  →  RSVP
 Customer sees guests, responses and analytics (real data only)
```

The same original template can be used by any number of customers at once. Each customer's content, guests and responses live only on their own rows.

---

## Quick start (Windows, Git Bash or PowerShell)

**Prerequisites:** Node.js 20+ and PostgreSQL 16+ (a local install, or `docker compose up -d` using the included `docker-compose.yml`).

**1. Databases** (pgAdmin Query Tool or `psql -U postgres`):

```sql
CREATE USER vowverse WITH PASSWORD 'choose-a-password' CREATEDB;
CREATE DATABASE vowverse OWNER vowverse;
CREATE DATABASE vowverse_test OWNER vowverse;   -- automated tests only
```

**2. Backend**

```bash
cd backend
npm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env`. The API refuses to start while placeholders remain.
- `DATABASE_URL`: your password.
- `JWT_ACCESS_SECRET` and `INVITE_LINK_SECRET`: two **different** random values. Generate each with `node -e "console.log(require('crypto').randomBytes(64).toString('base64url'))"`.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the first admin account. Wrap the password in quotes if it contains `#`.

```bash
npx prisma migrate deploy     # creates / upgrades all tables (keeps existing data)
npm run db:seed               # 5 categories, 21 templates, first admin
npm run start:dev             # API on http://localhost:3000/api
```

**3. Frontend** (second terminal):

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173 (proxies /api and /uploads to :3000)
```

**4. Try the whole flow**

1. Register a customer. With `MAIL_TRANSPORT=console` no email is sent: the verification link appears in the backend terminal. Open it, then sign in.
2. Open **Browse Templates** (or the public `/templates` page, which needs no sign-in). Click **Live preview** to see a template as a real website on desktop, tablet and mobile.
3. Click **Customize design**. Your own copy opens in the editor with the template's sample content. Editing is free. Replace the content with your own, then click **Pay & publish**. The checkout is a demo: use card `4242 4242 4242 4242`, any future expiry and any 3-digit code (`4000 0000 0000 0002` shows a declined card). Then click **Copy URL**.
4. Open the URL in a private window and RSVP. Add guests under Guest Management to send personal links.

---

## Project structure

```
backend/
  prisma/            schema.prisma · migrations/ (incl. data migration of the old card system) · seed.ts
  src/
    site/            ★ the template vocabulary: section & field types, theme rules, validation,
                       render-payload builder, category starter kits
    templates/       catalogue (customers) + library/builder API (admins) + categories
    requests/        template requests & approval state machine
    invitations/     customer invitation instances (validated edits, slugs, publish)
    events/          customer events, guests, RSVP history & analytics (+ ownership guard)
    public/          public website + RSVP (slug, personal tokens, open RSVP)
    media/           media library (customer event photos, template/library assets)
    uploads/         storage driver: local disk or Cloudinary (magic-byte checked)
    admin/ customer/ dashboards, lists, analytics
    auth/ users/ common/ config/ mail/ settings/ prisma/   (unchanged foundation + profile/password change)
  test/              e2e: auth, rbac, data-isolation, rate-limit, platform
frontend/src/
  site/              ★ the reusable website renderer (one component tree for every template),
                       sections, opening animations, decorations, RSVP form, device preview
  admin/             dashboard, catalog (categories, template library), templates (builder), requests, pages
  customer/          dashboard, templates (browse/preview), requests, invitations (list, editor), events, guests, analytics
  guest/             public /invite/:slug page (+ legacy /i/:token redirect)
  components/        ui kit, charts, fields (dynamic field editors, image picker), layout, workflow
  services/api/      typed API client
api-tests/bruno/     Bruno collection (70 requests, full workflow)
docs/                SETUP · ARCHITECTURE (with ER diagram) · API · SECURITY · TESTING · DEPLOYMENT
```

## Documentation

| Doc | Contents |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | All environment variables, storage, Windows notes, troubleshooting |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Beginner-friendly architecture, template system, workflows, ER diagram |
| [docs/API.md](docs/API.md) | Every endpoint, by portal |
| [docs/SECURITY.md](docs/SECURITY.md) | Auth, RBAC, ownership/IDOR protection, public-site scoping |
| [docs/TESTING.md](docs/TESTING.md) | Automated suites and the Bruno walkthrough |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel + Render + Supabase + Cloudinary, with current free-tier caveats |

## Scripts

| Where | Command | Purpose |
|---|---|---|
| backend | `npm run start:dev` | API with hot reload |
| backend | `npx prisma migrate deploy` | Apply migrations |
| backend | `npm run db:seed` | Categories, starter templates, first admin (idempotent) |
| backend | `npm test` / `npm run test:e2e` | Unit / e2e (e2e needs the test DB) |
| frontend | `npm run dev` / `npm run build` / `npm test` | Dev server / production build / Vitest |

## What changed from the original system

- **Templates are now complete websites.** Previously a template was one of four hard-coded cards plus colours. Now each template has configurable sections (15 types), field definitions (14 types, admin-controlled: editable, required, visible, defaults, validation), a theme (palette, fonts, decoration, hero layout, opening animation, 3D effects), customer permissions and sample data.
- **Workflow.** Previously the admin designed each customer's card. Now customers live-preview any template for free and click Customize design to edit their own copy straight away. The template request and approval step has been removed (old approved requests can still be turned into websites through the API).
- **Public URLs.** Each invitation now has `/invite/<slug>`. Personal guest links use `?g=<token>`, and old `/i/<token>` links redirect automatically.
- **RSVP.** Added open RSVP with duplicate-email protection, RSVP history, dietary requirements, a host setting for allowing updates, guest groups, and sent/viewed/responded tracking.
- **Media library.** Added a media library with a Cloudinary driver, plus charts and analytics, profile editing and password change.
- **Data migration.** `20261201120000_website_template_platform` converts existing data: old requests become template requests, delivered invitations become published websites, and messages and RSVP replies are kept.
- **Demo mode removed.** `VITE_DEMO` was in-browser fake data. The platform now always uses the real API.

## Known limitations

- **Payments are demo only.** Each template has a price (set in the template builder; currency in Admin → Settings). Customers pay once to publish, but no payment gateway is connected and no money moves. Admins see every payment and revenue totals under **Payments**, and can turn pay-to-publish off for everyone (Payments page or Settings). Websites published before pay-to-publish was added count as paid.

- Invitations are not emailed or texted to guests. Hosts copy personal links and share them, and copying a link marks it as "sent".
- Admins see **aggregated** guest numbers only. Guest names, emails and messages stay private to the host (a deliberate privacy decision).
- Changes an admin makes to a template's sections, fields or theme apply to every website using it. Customer content is never touched. There is no template versioning yet.
- Open RSVP identifies a reply by email. A second reply with the same email is refused, and the guest must use the personal token returned the first time (it's remembered on their device) or ask the host.
- 3D effects are CSS 3D (tilt cards, envelope flap, gates), not Three.js, to keep public pages light.
- Rate limiting is in memory (per instance).
- Fonts load from Google Fonts.
