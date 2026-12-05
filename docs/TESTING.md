# Testing

## Automated tests

| Suite | Command | Tests | What it covers |
|---|---|---|---|
| Backend unit | `cd backend && npm test` | 22 | `RolesGuard`, config validation, and the template rules engine: field-value validation per type (https-only links, dates, numbers, selects, colours, image permissions, list shapes), theme rules, customer theme permissions, hideable sections, RSVP setting fallback, required fields |
| Backend e2e | `cd backend && npm run test:e2e` | 90 | Full HTTP pipeline (real guards, pipes, filter) against a **real PostgreSQL test database** |
| Frontend | `cd frontend && npm test` | 50 | Auth forms and route protection, the website renderer (incl. RSVP confetti and accessible animated names), public invitation page and RSVP flows, CSV/line guest import, dashboard count-up numbers, utilities |

### Running the e2e suite

- The test database is rebuilt from `prisma/migrations/*` before each run (it must have `test` in its name), and suites truncate tables.
- Default target is `DATABASE_URL` in `backend/.env.test` (`vowverse_test`, set its password).
- Or point it at any disposable database, e.g. a throwaway Docker container:
  ```bash
  docker run -d --name vv-test-pg -e POSTGRES_USER=vowverse -e POSTGRES_PASSWORD=vowverse_dev -e POSTGRES_DB=vowverse_test -p 5433:5432 postgres:16-alpine
  TEST_DATABASE_URL="postgresql://vowverse:vowverse_dev@localhost:5433/vowverse_test" npm run test:e2e
  ```
  PowerShell: `$env:TEST_DATABASE_URL="..."; npm run test:e2e`.

### Backend e2e coverage (`backend/test/`)

- **auth / rbac / rate-limit** (unchanged foundation): registration (CUSTOMER only, `role` rejected), verification, login states, refresh rotation and reuse detection, logout / logout-all, password reset, role checks with DB-sourced roles, rate limits.
- **data-isolation**: Customer A gets **404** for every one of Customer B's resources: events, guests, responses, stats, invitations (read, edit, preview, publish), template requests (read, cancel, create-invitation), media (list, upload). A's lists never contain B's data. Client-supplied owner ids are rejected, and malformed ids return 404.
- **platform**:
  - *Admin catalogue:* the five system categories are protected (no delete, re-slug or deactivate); new templates start as DRAFT with the category starter website; theme validation; drafts hidden from customers; admin preview with sample data; atomic structure save that keeps section ids (duplicate keys, core-key type, SELECT options, default-value type and section style are validated); publish, duplicate and archive; deleting a used template is refused.
  - *Approval workflow:* only published templates can be requested; an **unapproved request can't become an invitation (409)**; asking for information requires a note; internal notes are hidden from the customer; a customer reply returns the request to PENDING; the state machine is enforced; approval → invitation is created once (idempotent), prefilled from the request; a used approval can't be revoked; rejection requires a note; customers can cancel.
  - *Template reuse and isolation:* two customers use the same template. Typed and validated values (unknown field, bad date, `javascript:` link, deadline after the event, malformed list items are all rejected). Images must come from the customer's own uploads, and in-use photos can't be deleted. Theme changes are limited to the colours/fonts the template permits, and only hideable sections can be hidden. **One customer's changes never touch the other's invitation or the original template.** Slugs are unique and validated, with reserved words refused. Publishing requires the required fields.
  - *Public site and RSVP:* no login needed and no private data leaked; draft, unknown and path-traversal slugs return 404; view counting. Personal links record opening and enforce party size; updates are kept as history; tokens from another event, tampered tokens and reset links are refused. Open RSVP requires name + email, rejects a duplicate email (409) and returns a token for updates. Hosts can disable open RSVP and updates. RSVPs close at the deadline. RSVP data is isolated per event. Unpublishing takes the site offline. Legacy `/i/<token>` links resolve.
  - *Guests and analytics:* bulk import; mark-sent ignores other events' guests; host-recorded replies are capped at party size and logged; customer analytics by group with a 30-day trend; the admin dashboard, guest overview (**no personal data**), analytics and invitations list; admin moderation; customer profile with request history; deleting an event cascades.
  - *Admin misc and profile:* customer search, disable/enable, registration toggle, media library (template/library scopes, in-use protection, customer forbidden), profile name change (role field rejected), password change (current password required, other sessions revoked).

### Frontend coverage

- **SiteRenderer**: renders sections with the customer's data; empty sections are hidden; the same template renders different customers independently; preview mode never submits RSVPs; closed-RSVP message; the opening screen is shown and can be skipped; placeholder interpolation.
- **InvitePage**: opens without login and remembers a personal token; personal-link RSVP within party size; open RSVP validation and token storage; duplicate-email error from the server; open RSVP disabled; friendly 404; legacy link redirect.
- **Guest import**: line format and CSV with header mapping in any order.
- Login/registration forms, route guards and utilities (unchanged).

### End-to-end smoke run

A 37-check script was run against the real API and a seeded database (no mocks). It covers two customers requesting the same template, admin approval, website creation, a real image upload, publishing, independent public sites, personal and open RSVPs, duplicate protection, analytics and role checks. Re-create it from the Bruno collection below, which follows the same flow.

### Not automated

- Visual and responsive appearance in real browsers (layouts use container queries; check desktop, tablet and mobile in the device preview and on a phone).
- Cloudinary uploads against a live account.
- Real SMTP delivery.

## Manual API testing with Bruno

1. Install Bruno (usebruno.com) → **Open Collection** → `api-tests/bruno`, environment **Local**. Set the secret `adminPassword`.
2. Run the folders in order. Login requests store `customerToken` / `adminToken` (and `accessToken`) automatically; later requests store `templateId`, `requestId`, `invitationId`, `slug`, `eventId`, `guestId` and `inviteToken`.

| Folder | What it does |
|---|---|
| `00 Health` | Health check |
| `01 Auth` | Register → verify (copy the token from the backend console into `verifyToken`) → login (customer) → refresh, logout, me |
| `02 Password reset` | Forgot → validate → reset (token from the console) |
| `03 Admin` | Admin login, dashboard, customers; customer token → 403 |
| `04 Catalogue` | Categories (five system ones), templates, full website preview |
| `05 Template requests` | Submit request; status field rejected; **create website before approval → 409** |
| `06 Admin approval` | Pending list, note required, internal note, approve, customer can't approve, builder structure and preview |
| `07 Admin management` | Categories, templates, customers, settings |
| `08 Invitation website` | Create from approved request, personalise, locked design → 400, unsafe link → 400, preview, publish |
| `09 Guests & RSVP stats` | Add / bulk add / mark sent / list / stats / analytics / dashboard |
| `10 Public website` | Open site, personal link, RSVP via link, open RSVP, duplicate → 409, tampered token → 404, unknown → 404, legacy link |
| `11 Admin overview` | Dashboard, invitations, guest aggregates, analytics, media |

Run `01 Auth / Login (customer)` again before `08`–`09` if you ran admin folders in between. Customer requests use `customerToken`, so they don't depend on which login ran last.

**Postman:** recreate the requests from `docs/API.md`, keep cookies on, and send `X-Requested-With: XMLHttpRequest` on refresh/logout.
