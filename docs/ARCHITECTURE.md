# Architecture

## 1. Overview (in plain words)

Think of the platform as a **website factory**:

- A **Template** is a mould. An admin designs it once: which sections the website has (hero, countdown, story, gallery, map, RSVP…), what **fields** it needs (bride's name, date, venue, photos…), and how it looks (its **theme**).
- A **Template request** is a customer asking to use that mould for their event. An admin approves it, asks for more information, or rejects it.
- An **Invitation** is what comes out of the mould for one customer. It stores only that customer's values (names, photos, schedule), the design choices the template allows (colours and/or fonts), which optional sections they hid, and their RSVP options. It points back to the template but never changes it.
- The **renderer** (`frontend/src/site`) is the machine that turns *template + invitation data* into a live website. The same component renders the admin's template preview, the customer's live editor preview and the public page guests see, so they always match.

```
┌──────────────┐  REST /api  ┌──────────────────┐  Prisma  ┌──────────────┐
│ React SPA    │────────────▶│ NestJS API       │─────────▶│ PostgreSQL   │
│ admin/ customer/ guest/    │ guards: throttle │          │              │
│ site/ (renderer)│          │ → JWT → roles    │          └──────────────┘
└──────────────┘             │ → ownership      │  files   ┌──────────────┐
   /invite/<slug>  (public)  │ site/ (rules)    │─────────▶│ disk or      │
                             └──────────────────┘          │ Cloudinary   │
                                                           └──────────────┘
```

### Why one renderer instead of one website per template?

Each template is **data**: rows in `template_sections` and `template_fields`, plus a `theme` JSON. The renderer has one React component per section type and reads everything else from the theme: colours, fonts, decoration (florals, gold frame, confetti, balloons, geometric, waves, hearts, stars, leaves), hero layout (centered, split, full-bleed, framed, arch) and opening animation (envelope, curtain, gate, fade). New templates therefore need **no code**: an admin combines sections, fields and theme in the builder. The 21 seeded templates look different from each other for exactly this reason.

### Template building blocks

| Concept | Where | Notes |
|---|---|---|
| Section types (15) | `backend/src/site/site.constants.ts` | OPENING, HERO, INTRO, COUNTDOWN, STORY, GALLERY, EVENT_DETAILS, SCHEDULE, SPEAKERS, LOCATION, DRESS_CODE, GIFTS, RSVP, CONTACT, FOOTER |
| Section settings | `template_sections` | title / subtitle / fallback copy with `{{fieldKey}}` placeholders, enabled, *customer can hide*, order, style (background, alignment, animation, spacing, background image), config (show date / map / logo) |
| Field types (14) | `site.constants.ts` | TEXT, TEXTAREA, DATE, TIME, DATETIME, IMAGE, GALLERY, URL, NUMBER, SELECT, COLOR, EMAIL, PHONE, LIST |
| Field settings | `template_fields` | key, label, type, group, help, placeholder, required, **editable by customer**, visible, default value, validation (min/max length or value), options |
| Core keys | `CORE_FIELDS` | `title, hostNames, message, eventDate, endDate, venue, venueAddress, mapUrl, dressCode, rsvpDeadline, coverImage` are stored on the **Event** row (one source of truth for dashboards, countdowns and RSVP deadlines); all other keys go to `Invitation.content` |
| Theme | `templates.theme` | validated key-by-key (`site-validation.ts`); customers may override colours / fonts only if the template's settings allow it |
| Starter kits | `site/starter-kits.ts` | complete section + field + sample-data sets per category, used by the seed and "New template" |

### How a page is assembled (`site-render.ts › buildSitePayload`)

```
values   = field defaults  →  invitation.content  →  event core columns     (template preview: defaults → sampleData)
theme    = DEFAULT_THEME   →  template.theme      →  invitation.theme (allowed keys only)
sections = template sections, enabled, minus those the customer hid (only if hideable), sorted
rsvp     = template RSVP defaults → invitation settings, + open/closed window (deadline, event date, cancelled)
```

Hidden fields (`isVisible=false`) are stripped. The payload never contains owner, email or guest-list data.

## 2. Authentication flow

### Register → verify → login

```
SPA                          API                                       DB / Mail
 │ POST /auth/register ─────▶│ validate DTO (no role field allowed)
 │                           │ argon2id(password); role = CUSTOMER ───▶ users
 │                           │ token = random(256 bit)
 │                           │ store sha256(token), +24h ─────────────▶ email_verification_tokens
 │◀── 201 {requiresEmailVerification} │ email link ?token=… ─────────────▶ SMTP / console (dev)
 │ POST /auth/verify-email {token} ──▶│ lookup by hash, check expiry → users.emailVerified = true
 │ POST /auth/login ─────────▶│ verify password (dummy hash if unknown email)
 │                           │ check isActive, emailVerified
 │                           │ create Session (30-day cap) + RefreshToken (7 days, hashed)
 │◀── 200 {user, accessToken} + Set-Cookie vv_rt (HttpOnly, SameSite=Strict, Path=/api/auth)
 │ navigate by user.role: ADMIN → /admin/dashboard, CUSTOMER → /customer/dashboard
```

### Requests and silent refresh

- **Access token:** a JWT, HS256, 15 minutes. Claims: `sub` (user id), `sid` (session id), `role`. Issuer and audience are checked.
- **On every authenticated request**, `JwtStrategy` loads the session and user from the database. It rejects the request if:
  - the session is revoked or expired,
  - the user is disabled.

  It then attaches **the database role**, so role changes and logouts take effect immediately rather than after up to 15 minutes. The cost is one indexed lookup per request.
- **On a 401**, the Axios interceptor calls `POST /auth/refresh` once. Concurrent 401s share that single call. It then retries the original request. If the refresh fails, AuthContext clears the session and the router sends the user to `/login`.
- **On page reload**, the access token is gone because it was only in memory. `AuthProvider` calls `/auth/refresh`, using the HTTP-only cookie, then `/auth/me`. Until that finishes, protected routes show a loader rather than redirecting.

### Refresh-token rotation and reuse detection

```
login           → Session S, RT1 (hash stored)
refresh(RT1)    → RT1.revokedAt = now, RT1.replacedById = RT2; cookie = RT2
refresh(RT2)    → RT3 …
refresh(RT1)    → RT1 already rotated:
                    • within 10 s  → 401 only (benign multi-tab race)
                    • after 10 s   → THEFT: revoke Session S and all its tokens → 401
```

- Claiming a token uses an atomic `updateMany … WHERE revokedAt IS NULL`. Two concurrent refreshes can't both succeed.
- Each refresh token expires after 7 days (sliding). The session has an absolute 30-day cap.

### Logout and invalidation

| Event | Effect |
|---|---|
| `POST /auth/logout` | Current session revoked; cookie cleared; other tabs signed out via `BroadcastChannel` |
| `POST /auth/logout-all` | Every session for the user revoked |
| Password reset | Every session revoked; `passwordChangedAt` set |
| Account disabled | The next request with any token fails; refresh fails |
| Refresh-token reuse | That session revoked |

### Password reset

1. `forgot-password`:
   - Always returns the same response.
   - If the account exists and is active: outstanding reset tokens are marked used, a new random token is created (stored hashed, expires in 30 minutes), and it is emailed.
2. `reset-password/validate` lets the page show "expired" or "invalid" before the user types anything.
3. `reset-password` atomically consumes the token, sets the new Argon2id hash, then revokes all sessions.
4. The reset and verification pages remove `?token=` from the address bar as soon as they've read it.

## 3. Role-based access control

| Layer | Mechanism |
|---|---|
| API (authoritative) | `JwtAuthGuard` (global) → `RolesGuard` (global) reading `@Roles(Role.ADMIN)` / `@Roles(Role.CUSTOMER)` on controllers |
| Role source | `users.role` loaded per request. Token claims are informational only |
| Admin creation | `npm run db:seed` from environment variables. No API path creates or promotes admins |
| Frontend | `<ProtectedRoute>` (session) → `<RoleGuard allow={[...]}>` → page. Wrong role: `<Navigate to="/unauthorized">`, and the page never renders |
| Post-login redirect | `safeRedirect(from, role)` only allows internal paths inside the role's own area (no open redirects) |

Add a new protected module like this:

```ts
@Roles(Role.ADMIN)          // or Role.CUSTOMER — omit for "any signed-in user"
@Controller('admin/templates')
export class AdminTemplatesController { … }
```

Public endpoints must opt out explicitly with `@Public()`.

## 4. Customer data ownership

**Rules**

1. **Never trust client-supplied owner or customer IDs.** DTOs have no such fields, and the ValidationPipe rejects unknown properties.
2. **Identity comes from `@CurrentUser()`**, which is filled in from the validated token and the database.
3. **The ownership condition is part of the query:** `findFirst({ where: { id, ownerId: user.id } })`. There is no check-then-fetch race.
4. **Return 404 for someone else's resource**, so IDs can't be probed.
5. **Reach child resources (guests, RSVPs, invitations) through an owned event.** One check protects the whole tree.

**Reusable building blocks** (`src/events/`)

- `EventOwnershipService.findOwnedEventOrThrow(eventId, userId)`
- `EventOwnerGuard`: put it on any route with `:eventId`. It resolves the event for the current user and attaches it to the request.
- `@OwnedEvent()`: a parameter decorator that injects the verified event.

```ts
@Roles(Role.CUSTOMER)
@Controller('events/:eventId/guests')
export class GuestsController {
  @UseGuards(EventOwnerGuard)
  @Get()
  list(@OwnedEvent() event: Event) {
    return this.guests.findMany({ where: { eventId: event.id } });
  }

  @UseGuards(EventOwnerGuard)
  @Patch(':guestId')
  update(@OwnedEvent() event: Event, @Param('guestId') guestId: string, @Body() dto: UpdateGuestDto) {
    // Scope the child by BOTH ids so a guest from another event can't be addressed
    return this.prisma.guest.updateMany({ where: { id: guestId, eventId: event.id }, data: dto });
  }
}
```

**Where ownership is enforced**

| Resource | How |
|---|---|
| Events, guests, RSVP stats, responses, event media | `EventOwnerGuard` on every `/events/:eventId/...` route; children are queried with `eventId: event.id` |
| Template requests | `findFirst({ where: { id, customerId: user.id } })` in `RequestsService.ownedOrThrow` |
| Invitations | `findFirst({ where: { id, event: { ownerId: user.id } } })` in `InvitationsService` |
| Images on an invitation | must be media of **this** event (or template/library assets) — checked per value |
| Analytics / dashboard | filtered by `ownerId: user.id`; `?eventId=` must also be owned (404 otherwise) |
| Admin views | separate `@Roles(Role.ADMIN)` controllers under `/admin/*`; guest data only aggregated |

The e2e suite (`test/data-isolation.e2e-spec.ts`) proves that Customer A can't read or modify Customer B's events, guests, RSVP data, requests, invitations or media.


## 5. Template request & approval workflow

```
            customer edits / replies                admin
PENDING ◀──────────────── NEEDS_INFORMATION ◀── (note required) ──┐
   │  ├── admin: APPROVED ───────────────► APPROVED ──► customer creates event + invitation (once)
   │  ├── admin: REJECTED (note required) ► REJECTED ──► admin may re-approve or reopen
   │  └── customer: CANCELLED
   └── NEEDS_INFORMATION → customer message / edit → back to PENDING
APPROVED → REJECTED only while no invitation was created.
```

- The state machine lives in `requests.service.ts` (`REQUEST_TRANSITIONS`). Every decision is a **compare-and-set** (`updateMany where status = current`), so two admins can't both decide.
- `POST /invitations { requestId }` checks on the server that the request belongs to the caller and is **APPROVED**, then creates the Event and Invitation in one transaction. It claims the request with another compare-and-set, so double clicks can't create two events. The call is idempotent: repeating it returns the existing invitation.
- Request fields: event title, date and time, venue, address, guest estimate, contact details, message, special requirements, photo preferences, plus category-specific names (bride/groom, partners, celebrant + age, years, company). The names pre-fill the matching template fields of the new invitation.
- Every step is recorded in `request_activities`. `NOTE` entries are admin-only (`isInternal`); customers see the rest as a conversation. Admins and customers are notified by email (or by the console fallback in development).

## 6. Invitation editing, publishing and the public website

- **Editing** (`PATCH /invitations/:id`). Each value is validated against its **template field**. The field must exist and be editable and visible. The value is checked against its type (https-only URLs, ISO dates, `HH:MM` times, select options, hex colours, list item shape, length limits, and event-column limits for core keys). Images must be media uploaded to *this* event, the template's assets, the shared library, or a template default. Theme overrides are allowed only for permitted colour or font keys, and section hiding only for hideable sections.
- **Publishing** checks that every required visible field has a value and that the event is not cancelled. States: DRAFT → PUBLISHED ⇄ UNPUBLISHED. Admins can also take a site offline for moderation.
- **Slugs** must be unique, 3–60 characters of `a-z0-9-`, and not on the reserved list. A database CHECK constraint backs this up.
- **Public site** (`GET /api/public/invites/:slug`). Only PUBLISHED invitations are served. Unknown, draft and offline sites all return the same 404, so slugs can't be probed. Each view increments `viewCount`.

### RSVP

| Who replies | How it's identified | Duplicates |
|---|---|---|
| Guest on the host's list | Personal link `?g=<guestId>.<HMAC>`, valid only for **that event's** invitation; revocable by "reset link" | Same guest row is updated (if the host allows updates); every submission is kept in `rsvp_responses` |
| Anyone with the URL (if *open RSVP* is on) | Name + email. A guest row (`source = OPEN_RSVP`, group "Open RSVP") is created and a personal token returned, which the browser remembers | A second reply with the same email for the event → **409**; changing it requires the returned token |
| Host | Records phone or in-person replies in Guest Management | Logged with `source = HOST` |

RSVPs close at the deadline, after the event date, or when the event is cancelled. The number attending is capped at the guest's party size (or the open-RSVP maximum). Dietary requirements and messages are stored only when the host collects them. Public endpoints are rate-limited.

Guest invitation status is derived as follows: **Responded** if the guest replied; otherwise **Viewed** if they opened their personal link; otherwise **Sent** if the host marked it sent or copied the link; otherwise **Not sent**.

## 7. Database (ER diagram)

```mermaid
erDiagram
  users ||--o{ sessions : has
  users ||--o{ template_requests : submits
  users ||--o{ events : owns
  users ||--o{ media : uploads
  categories ||--o{ templates : groups
  templates ||--o{ template_sections : "has (cascade)"
  templates ||--o{ template_fields : "defines (cascade)"
  templates ||--o{ template_requests : "requested in (restrict)"
  templates ||--o{ invitations : "instantiated by (restrict)"
  templates ||--o{ media : assets
  template_requests ||--o{ request_activities : timeline
  template_requests |o--o| events : "becomes (event_id unique)"
  events ||--o| invitations : "has one (event_id unique)"
  events ||--o{ guests : invites
  events ||--o{ rsvp_responses : collects
  events ||--o{ media : photos
  guests ||--o{ rsvp_responses : submits

  templates { uuid id PK; string slug UK; enum status; json theme; json settings; json sample_data; uuid category_id FK }
  template_sections { uuid id PK; uuid template_id FK; string type; bool is_enabled; bool customer_can_hide; int sort_order; json config; json style }
  template_fields { uuid id PK; uuid template_id FK; string key; string type; bool is_required; bool is_editable; bool is_visible; json default_value }
  template_requests { uuid id PK; uuid customer_id FK; uuid template_id FK; enum status; uuid event_id FK "unique"; json details }
  events { uuid id PK; uuid owner_id FK; string title; datetime event_date; string venue; datetime rsvp_deadline; enum status }
  invitations { uuid id PK; uuid event_id FK "unique"; uuid template_id FK; string slug UK; enum status; json content; json theme; json section_overrides; json settings; int view_count }
  guests { uuid id PK; uuid event_id FK; string email; string group_name; int party_size; enum rsvp_status; datetime sent_at; datetime invitation_opened_at; int invite_version }
  rsvp_responses { uuid id PK; uuid event_id FK; uuid guest_id FK; enum status; int attending_count; enum source; datetime created_at }
  media { uuid id PK; enum scope; uuid template_id FK; uuid event_id FK; string url; string storage_key; string driver }
```

Indexes cover every foreign key and filter: status + date on requests, slug and status on invitations, `(event_id, rsvp_status)` and `(event_id, email)` on guests, and `(event_id, created_at)` on responses. Templates in use can't be deleted (`RESTRICT`), so they're archived instead. Deleting an event cascades to its invitation, guests, responses and media rows; files are removed from storage too. The five system categories have `is_system = true` and can't be deleted, re-slugged or deactivated.

## 8. Media storage

`UploadsService` decides the file type from its **magic bytes** (JPG, PNG, WebP), enforces `UPLOAD_MAX_MB`, and stores files under random names. With `STORAGE_DRIVER=local` (the default), files go to disk and are served read-only from `/uploads`. With `cloudinary`, uploads are signed calls to Cloudinary's REST API. The database keeps only metadata (`media`: URL, storage key, driver, MIME type, size). An image that's still in use can't be deleted.

## 9. Frontend structure

| Folder | Contents |
|---|---|
| `site/` | Renderer (`SiteRenderer`), sections, `RsvpSection`, `Opening`, `Decorations`, motion helpers (`Reveal`, `Tilt`), theme helpers, `DevicePreview` (desktop / tablet / mobile frame). Layout uses **CSS container queries**, so a 390 px preview frame really lays out as mobile. |
| `admin/` | Dashboard, template library, **builder** (`templates/TemplateBuilderPage.tsx`: live client-side preview, drag-and-drop sections and fields), requests, events, invitations, guests, analytics, media, categories, settings |
| `customer/` | Dashboard, browse and preview, request form and requests, **invitation editor** (instant live preview, save / publish / unpublish / copy URL), events, guests (import/export CSV, mark sent), analytics |
| `guest/` | `/invite/:slug` public page and the legacy `/i/:token` redirect |
| `components/` | UI kit, charts (validated colour tokens, hover tooltips, table view), dynamic field editors and image picker |

Routes are **code-split**, so a guest opening an invitation downloads the renderer, not the dashboards.

## 10. Key backend files

| File | Responsibility |
|---|---|
| `site/site.constants.ts`, `site/site-validation.ts`, `site/site-render.ts` | Template vocabulary, all value/theme/settings validation, render payload |
| `templates/templates.service.ts` | Catalogue, builder (atomic structure save keeping section ids), status rules, duplicate, delete protection |
| `requests/requests.service.ts` | Approval state machine, notes, notifications |
| `invitations/invitations.service.ts` | Create from approved request, validated edits, slugs, publish |
| `public/public.service.ts` | Public site, personal-link and open RSVP, legacy link resolution |
| `events/events.service.ts` | Events, guests, RSVP history, analytics |
| `media/media.service.ts`, `uploads/uploads.service.ts` | Media library and storage drivers |
| `prisma/migrations/20261201120000_website_template_platform` | Schema + data migration from the old card system |
