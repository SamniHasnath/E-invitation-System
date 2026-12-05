# Security implementation summary

| Requirement | Implementation | Where |
|---|---|---|
| Password hashing | Argon2id (m=19 MiB, t=2, p=1, the OWASP baseline). Never stored or logged in plaintext | `auth/password.service.ts`, `common/utils/argon2-options.ts` |
| Password policy | 8–128 chars, upper + lower + digit. Enforced by DTO (server) and mirrored in the UI | `common/utils/password-policy.ts`, `frontend/src/utils/validation.ts` |
| JWT authentication | HS256, 15 min, issuer + audience pinned, algorithm allow-list, secret ≥ 32 chars from env | `auth/auth.module.ts`, `auth/strategies/jwt.strategy.ts` |
| Token storage (client) | Access token **in memory only**. Refresh token in an **HttpOnly, SameSite=Strict, Secure (prod), Path=/api/auth** cookie. Nothing in localStorage | `services/api/tokenStore.ts`, `auth.controller.ts` |
| Token storage (server) | Refresh, reset and verification tokens stored as **SHA-256 hashes** of 256–384-bit random values | `common/utils/crypto.util.ts`, `schema.prisma` |
| Refresh-token rotation | New token on every refresh. Old one revoked atomically | `auth/session.service.ts` |
| Refresh-token revocation and reuse detection | A replayed rotated token (outside a 10 s multi-tab grace window) revokes the whole session | `session.service.ts` |
| Session invalidation | Logout, logout-all, password reset and account disable take effect on the next request (session checked in the DB each time) | `jwt.strategy.ts` |
| Token expiration | Access 15 min. Refresh 7 days sliding. Session 30 days absolute. Reset 30 min. Verification 24 h | `.env` |
| Single-use reset tokens | Consumed atomically. Older tokens invalidated when a new one is issued | `auth.service.ts` |
| Role-based authorization | Global deny-by-default auth guard + `RolesGuard`. Role read from the **database**, not the token | `common/guards/*`, `app.module.ts` |
| Privilege escalation | Registration has no role field and extra fields are rejected (400). The role is hard-coded to CUSTOMER. Admins come only from the seed, which refuses to promote existing customers | `register.dto.ts`, `auth.service.ts`, `prisma/seed.ts` |
| Ownership checks | Owner taken from the token, ownership in the WHERE clause, 404 for others' resources | `events/event-ownership.service.ts`, `events/guards/event-owner.guard.ts` |
| Input validation | `class-validator` DTOs. `whitelist` + `forbidNonWhitelisted` + `transform`. Emails normalised. Lengths bounded | `app.setup.ts`, `*/dto/*` |
| Account enumeration | Login: identical 401 for unknown email and wrong password, plus a dummy Argon2 verify to equalise timing. Forgot-password and resend-verification: identical responses. Account status revealed only **after** a correct password | `auth.service.ts` |
| Rate limiting | Per IP: login, register, forgot/reset, verify, resend at `RATE_LIMIT_AUTH`/min. Everything else at `RATE_LIMIT_GLOBAL` | `auth/auth-throttle.decorator.ts`, `app.module.ts` |
| CSRF | SameSite=Strict cookie scoped to `/api/auth`. Cookie endpoints also require `X-Requested-With`, which forces a CORS preflight that unknown origins fail | `common/guards/csrf-header.guard.ts` |
| CORS | Explicit origin allow-list, credentials on, limited methods and headers | `app.setup.ts` |
| Security headers | Helmet defaults (HSTS, nosniff, frame-ancestors, etc.). `x-powered-by` disabled | `app.setup.ts` |
| Error handling | Uniform `{statusCode, code, message}`. Unknown errors logged server-side and returned as a generic 500. No stack traces or SQL in responses | `common/filters/all-exceptions.filter.ts` |
| Secrets and config | All secrets from environment variables. The app refuses to start without a strong JWT secret, refuses insecure cookies in production, and refuses the console mail transport in production | `config/configuration.ts`, `mail/mail.service.ts` |
| Open redirects | Post-login `from` only honoured for internal paths in the user's own area | `frontend/src/utils/roles.ts` |
| Guest invitation links | HMAC-SHA256-signed per guest, with a separate secret. Revocable via `inviteVersion`. Scoped to one invitation. Identical 404 for every failure. Rate limited | `guests/invite-link.service.ts`, `public/*` |
| File uploads | Magic-byte type detection (JPG/PNG/WebP only), size cap, random filenames, no user input in paths, read-only static serving with `nosniff`, owner-checked endpoints | `uploads/uploads.service.ts`, `app.setup.ts` |
| Admin actions | Disabling a customer revokes their sessions. Admin accounts can't be disabled through the API. Admins see event metadata but **not** guest lists or replies | `admin/*` |
| Request workflow integrity | Customers can't send design or status fields (DTO whitelist → 400). Edits are locked after SUBMITTED (409). Status changes are admin-only and limited to an explicit transition table (409 otherwise). Delivery requires the essential fields | `events/events.service.ts`, `events/requests.service.ts`, `events/dto/event.dto.ts` |
| Unsafe links | Event map links must be `https://` (no `javascript:` URLs) | `events/dto/event.dto.ts` |
| Token leakage via URL | Reset and verify pages remove `?token=` from the address bar right after reading it | `ResetPasswordPage.tsx`, `VerifyEmailPage.tsx` |

## Website-template platform controls

- **Approval is server-side.** `POST /invitations` checks that the request is owned and APPROVED inside the same transaction that claims it (compare-and-set). Hiding a button is never the only control.
- **Originals are read-only for customers.** Customers write only to their own `events` / `invitations` rows. Template sections, fields and theme are only read.
- **Allow-listed edits.** Every value is checked against a template field the admin marked *editable* and *visible*, then validated by type: https-only URLs (no `javascript:`), ISO dates, select options, hex colours, length limits, list item shape. Theme overrides are limited to permitted colour/font keys, and section hiding to hideable sections. Unknown keys → 400.
- **Image ownership.** Image values must be media uploaded to the same event, the template's own assets, the shared library, or a template default. A customer can't embed another customer's photos or arbitrary external images.
- **Uploads.** File type is detected from magic bytes (JPG/PNG/WebP), size is capped, names are random, and files are served with `nosniff`. Cloudinary uploads are signed server-side; the API secret never reaches the browser.
- **Public scope.** `/public/invites/:slug` serves only PUBLISHED invitations. The same 404 is returned for unknown, draft and offline sites. Payloads contain no owner, email or guest-list data. Personal tokens are HMAC-signed, bound to one guest **and** one event, and revocable. Public endpoints are rate-limited.
- **Duplicate RSVPs.** Open RSVP is keyed by email per event. A repeat reply needs the personal token returned the first time, and every submission is kept in `rsvp_responses`.
- **Admin privacy.** Admin guest views are aggregates only. Internal request notes are never returned to customers.
- **Rendering.** All template copy and customer text are rendered as React text (escaped). No HTML from data is injected.

## Deliberate trade-offs

- **Registration returns 409 EMAIL_TAKEN.**
  - The UI spec requires an "email already registered" state, so the register endpoint necessarily reveals whether an account exists.
  - Mitigation: it is rate limited.
  - Alternative if you'd rather close this: always return 201 and email the existing owner instead.
- **Session lookup on every request.** One indexed query buys instant revocation and live role checks, which is worth it at this scale.
- **SHA-256 (not Argon2) for tokens.** Tokens are high-entropy random values, so brute force isn't feasible. A fast hash allows an indexed lookup.

## Hardening backlog

- MFA (TOTP) for admins.
- Per-account lockout or back-off in addition to per-IP limits.
- A Redis store for rate limiting when running several instances.
- Audit log of sign-ins and security events.
- Content-Security-Policy tuned for the SPA host. Helmet's default CSP applies to API responses only.
- Admin endpoints to disable/enable users and force sign-out.
