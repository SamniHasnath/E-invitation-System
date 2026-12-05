# API reference

- **Base URL:** `http://localhost:3000/api`
- **Content type:** JSON
- **Auth:** `Authorization: Bearer <accessToken>` unless marked **Public**

## Conventions

- **Errors** always have this shape:
  ```json
  { "statusCode": 400, "code": "VALIDATION_FAILED", "message": "Please check the highlighted fields.", "errors": { "email": ["Enter a valid email address"] } }
  ```
- **Unknown fields are rejected** with 400 (e.g. `role` on register, `ownerId` on create event).
- **Cookie endpoints** (`/auth/refresh`, `/auth/logout`) require the header `X-Requested-With: XMLHttpRequest` (CSRF defence).
- **Rate limits:**
  - 🔒 marks endpoints limited to `RATE_LIMIT_AUTH`/min/IP (default 10).
  - Everything else uses `RATE_LIMIT_GLOBAL` (default 120).
  - Over the limit returns `429 RATE_LIMITED`.

### Error codes

| Code | HTTP | Meaning |
|---|---|---|
| `VALIDATION_FAILED` | 400 | Invalid input. `errors` holds per-field messages |
| `TOKEN_INVALID` / `TOKEN_EXPIRED` | 400 | Reset or verification token is unknown/used, or expired |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password (same response for unknown accounts) |
| `UNAUTHENTICATED` | 401 | Missing or invalid access token |
| `SESSION_INVALID` | 401 | Session revoked or expired, or refresh token invalid |
| `ACCOUNT_DISABLED` | 403 (login) / 401 (later requests) | `isActive = false` |
| `EMAIL_NOT_VERIFIED` | 403 | Customer must verify their email first |
| `FORBIDDEN` | 403 | Authenticated but wrong role |
| `CSRF_CHECK_FAILED` | 403 | Missing `X-Requested-With` on a cookie endpoint |
| `NOT_FOUND` | 404 | Missing, or **owned by someone else** |
| `EMAIL_TAKEN` | 409 | Registration with an existing email |
| `RATE_LIMITED` | 429 | Too many requests |

---

## Auth

### `POST /auth/register` — Public 🔒

```json
{ "name": "Amara Perera", "email": "amara@example.com", "password": "Celebrate2026", "confirmPassword": "Celebrate2026", "acceptTerms": true }
```

- **Password rule:** 8–128 characters with an uppercase letter, a lowercase letter and a number.
- **201** response:
  ```json
  { "user": { "id": "…", "role": "CUSTOMER", "emailVerified": false, … }, "requiresEmailVerification": true, "message": "…" }
  ```
- **Errors:** 400 `VALIDATION_FAILED` (includes passwords not matching), 409 `EMAIL_TAKEN`.
- The role is **always CUSTOMER**. Sending `role` returns 400.

### `POST /auth/login` — Public 🔒

```json
{ "email": "amara@example.com", "password": "Celebrate2026" }
```

- **200** response:
  ```json
  { "user": { …, "role": "ADMIN" | "CUSTOMER" }, "accessToken": "<JWT>", "expiresIn": 900 }
  ```
- Also sets the cookie `vv_rt=<opaque>; HttpOnly; SameSite=Strict; Path=/api/auth; Expires=…`
- **Errors:** 401 `INVALID_CREDENTIALS`, 403 `ACCOUNT_DISABLED`, 403 `EMAIL_NOT_VERIFIED`.

### `POST /auth/refresh` — Public (cookie) · header `X-Requested-With`

- Rotates the refresh cookie and returns a new access token. The **200** body has the same shape as login.
- **Errors:** 401 `SESSION_INVALID`. On failure the cookie is cleared.
- Reusing an already-rotated token revokes the whole session.

### `POST /auth/logout` — Public (cookie) · header `X-Requested-With`

- Revokes the current session and clears the cookie. Always returns 200.

### `POST /auth/logout-all` — Bearer

- Revokes every session of the current user.

### `GET /auth/me` — Bearer

- **200** response: `{ "user": { id, name, email, role, isActive, emailVerified, createdAt } }`

### `POST /auth/forgot-password` — Public 🔒

```json
{ "email": "amara@example.com" }
```

- Returns **200** with the same message whether or not the account exists.
- If the account exists, a 30-minute single-use link is emailed: `FRONTEND_URL/reset-password?token=…`

### `POST /auth/reset-password/validate` — Public 🔒

```json
{ "token": "…" }
```

- **200** `{ "valid": true }`, or 400 `TOKEN_INVALID` / `TOKEN_EXPIRED`.

### `POST /auth/reset-password` — Public 🔒

```json
{ "token": "…", "password": "NewVows2027", "confirmPassword": "NewVows2027" }
```

- **200** on success. The token is consumed and **all sessions are revoked**.
- **Errors:** 400 `TOKEN_INVALID` / `TOKEN_EXPIRED` / `VALIDATION_FAILED`.

### `POST /auth/verify-email` — Public 🔒

```json
{ "token": "…" }
```

- **200** `{ "message": "…", "alreadyVerified": false }`, or 400 `TOKEN_INVALID` / `TOKEN_EXPIRED`.

### `POST /auth/resend-verification` — Public 🔒

```json
{ "email": "amara@example.com" }
```

- Returns **200** with a generic message. A new link is sent only if the account exists and is unverified.

---

### `PATCH /auth/me` — Bearer
Body `{ name }`. Only the name can be changed (email and role cannot).

### `POST /auth/change-password` — Bearer 🔒
Body `{ currentPassword, password, confirmPassword }`. Wrong current password → 400. Every **other** session is revoked.

---

## Catalogue (any signed-in user)

| Method | Path | Notes |
|---|---|---|
| GET | `/categories` | Active categories + `publishedTemplates` count |
| GET | `/templates?category=<slug>&q=` | **PUBLISHED** templates in active categories (card data incl. theme for live thumbnails) |
| GET | `/templates/:id` | Published template detail: `editableFields`, `customization`, and `preview` (full site payload with sample data). Drafts → 404 |

## Customer (role CUSTOMER) — all scoped to the caller; others' ids → 404

### Template requests
| Method | Path | Notes |
|---|---|---|
| GET | `/template-requests` | My requests (template, linked event/invitation) |
| POST | `/template-requests` | `{ templateId, eventTitle, eventDate?, venue?, venueAddress?, guestEstimate?, contactName?, contactEmail?, contactPhone?, message?, specialRequirements?, photoPreferences?, details?: { brideName, groomName, partnerOne, partnerTwo, celebrantName, age, years, companyName, hostNames } }`. Template must be published. `status`/`customerId` → 400 |
| GET | `/template-requests/:id` | Detail + public timeline (internal notes excluded) |
| PATCH | `/template-requests/:id` | Edit while PENDING / NEEDS_INFORMATION (NEEDS_INFORMATION → PENDING) |
| POST | `/template-requests/:id/messages` | `{ message }` — reply / provide info (NEEDS_INFORMATION → PENDING) |
| POST | `/template-requests/:id/cancel` | PENDING / NEEDS_INFORMATION → CANCELLED |

### Invitation websites
| Method | Path | Notes |
|---|---|---|
| POST | `/invitations` | `{ requestId }` → creates Event + Invitation. **409 unless the request is APPROVED.** Idempotent |
| GET | `/invitations` | My websites (status, URL, views, guests, replies) |
| GET | `/invitations/:id` | Editor data: editable field definitions, current `values`, `theme`, `sectionOverrides`, `settings`, `customization`, `missingRequired`, `url` |
| PATCH | `/invitations/:id` | `{ values?, theme?, sectionOverrides?, settings?, slug? }` — see validation rules in ARCHITECTURE §6. Errors are keyed by field key |
| GET | `/invitations/:id/preview` | Full site payload (works for drafts) |
| POST | `/invitations/:id/publish` | 400 listing missing required fields; 409 if event cancelled |
| POST | `/invitations/:id/unpublish` | Takes the public site offline |
| GET | `/invitations/slug-check?slug=&invitationId=` | `{ available, reason? }` |

`settings` keys: `allowOpenRsvp`, `collectAttendingCount`, `collectDietary`, `collectMessage`, `allowUpdates` (booleans), `maxPartySize` (1–20).

### Events, guests, media
| Method | Path | Notes |
|---|---|---|
| GET | `/events` | My events with invitation summary |
| GET / PATCH / DELETE | `/events/:eventId` | Detail + stats / edit logistics & `status` (ACTIVE · COMPLETED · CANCELLED) / delete with website, guests, responses, photos |
| GET / POST | `/events/:eventId/guests` | List (with `invitationStatus`, `inviteUrl`) / add `{ name, email?, phone?, groupName?, partySize?, notes? }` |
| POST | `/events/:eventId/guests/bulk` | `{ guests: [...] }` (≤ 1000; used by CSV import) |
| POST | `/events/:eventId/guests/mark-sent` | `{ guestIds, sent }` — ids of other events are ignored |
| PATCH / DELETE | `/events/:eventId/guests/:guestId` | Edit / record a reply (`rsvpStatus`, `attendingCount`, `dietary`) / remove |
| POST | `/events/:eventId/guests/:guestId/reset-link` | Revokes the old personal link |
| GET | `/events/:eventId/rsvp-stats` | Totals by status, expected attendees, response rate |
| GET | `/events/:eventId/responses` | RSVP history (every submission) |
| GET / POST | `/events/:eventId/media` | List / upload (`multipart file`, JPG/PNG/WebP ≤ UPLOAD_MAX_MB) |
| DELETE | `/events/:eventId/media/:mediaId` | 409 if used on the website |

### Dashboard & analytics
| Method | Path | Notes |
|---|---|---|
| GET | `/customer/dashboard` | Requests, websites, guests, RSVP totals, upcoming events |
| GET | `/customer/analytics?eventId=` | Totals, per-event, per-group, 30-day trend (owned event only) |

## Admin (role ADMIN)

| Method | Path | Notes |
|---|---|---|
| GET | `/admin/dashboard` | Stats (customers, templates by status, requests by status, live websites, events, RSVP), pending requests, upcoming events, templates per category, 30-day trends |
| GET | `/admin/customers?q=&status=&page=` · `/admin/customers/:id` | List / profile with events, invitations, request history |
| PATCH | `/admin/customers/:id/status` | `{ isActive }` (disabling revokes sessions) |
| GET / POST / PATCH / DELETE | `/admin/categories[/:id]` | System categories: no delete, no slug change, no deactivation (409) |
| GET | `/admin/templates?q=&status=&categoryId=&sort=&page=` | Library + `counts` by status |
| POST | `/admin/templates` | `{ name, categoryId, style?, description?, theme?, settings?, withStarterSections? }` → DRAFT with the category starter website |
| GET / PATCH | `/admin/templates/:id` | Full structure / metadata, `theme`, `settings`, `sampleData` (validated per field) |
| PUT | `/admin/templates/:id/structure` | `{ sections: [...], fields: [...] }` — atomic replace; existing section ids kept |
| PATCH | `/admin/templates/:id/status` | `{ status: DRAFT \| PUBLISHED \| INACTIVE \| ARCHIVED }` (publish needs a category, an enabled section and a Hero) |
| POST | `/admin/templates/:id/duplicate` | Copy as DRAFT |
| GET | `/admin/templates/:id/preview` | Site payload with sample data |
| DELETE | `/admin/templates/:id` | 409 if requested or used |
| GET | `/admin/template-requests?status=&q=&categoryId=&page=` | Queue + `counts` |
| GET | `/admin/template-requests/:id` | Detail, full timeline, `allowedTransitions` |
| PATCH | `/admin/template-requests/:id/status` | `{ status: APPROVED \| REJECTED \| NEEDS_INFORMATION \| PENDING, message? }` — note required for REJECTED / NEEDS_INFORMATION |
| POST | `/admin/template-requests/:id/notes` · `/messages` | Internal note / message to customer (emailed) |
| GET | `/admin/events` · `/admin/invitations` | All events / all invitation websites (filters + paging) |
| PATCH | `/admin/invitations/:id/unpublish` | Moderation |
| GET | `/admin/guests` | Per-event guest aggregates (no personal data) |
| GET | `/admin/analytics` | Platform RSVP totals, trend, by category, top events, reply sources |
| GET / POST / DELETE | `/admin/media[/:id]` | Library: `scope=TEMPLATE` (+`templateId`) or `LIBRARY`; delete refused if in use |
| GET / PUT | `/admin/settings` | Platform settings |

## Public (no authentication)

| Method | Path | Notes |
|---|---|---|
| GET | `/public/settings` | Site name, support email, registration open |
| GET | `/public/invites/:slug?g=<token>` | PUBLISHED site payload. With a valid token for **this** event: `guest` + `guestToken`; invalid token → `guestLinkInvalid: true`. Unknown / draft / offline → 404. Rate-limited |
| POST | `/public/invites/:slug/rsvp` | `{ status: ACCEPTED \| MAYBE \| DECLINED, guestToken? \| (name, email, phone?), attendingCount?, dietary?, message? }` → updated payload (+ `guestToken` for open RSVP). 403 closed / open RSVP disabled · 409 duplicate email or updates disabled · 404 bad token. Rate-limited |
| GET | `/public/guest-links/:token` | Legacy `/i/<token>` → `{ slug }` |

## Health
`GET /health` → `{ status: 'ok' }`

Uploaded files (local driver): `GET /uploads/<folder>/<random>.<ext>` (read-only, `nosniff`).
