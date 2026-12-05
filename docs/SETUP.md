# Setup guide

## 1. Requirements

- **Node.js 20+** (22 LTS recommended). Check with `node -v`.
- **npm 10+**
- **PostgreSQL 16**, either:
  - the Windows installer from postgresql.org (includes pgAdmin), or
  - Docker: `docker compose up -d` from the project root. This also creates `vowverse_test`.

## 2. Databases

Run these as a superuser (pgAdmin Query Tool, or `psql -U postgres`):

```sql
CREATE USER vowverse WITH PASSWORD 'choose-a-password' CREATEDB;
CREATE DATABASE vowverse OWNER vowverse;
CREATE DATABASE vowverse_test OWNER vowverse;
```

- `vowverse` is the development database.
- `vowverse_test` is **wiped on every e2e test run**. The test setup refuses to reset a database whose name doesn't contain "test".

## 3. Backend environment (`backend/.env`)

Copy `.env.example` to `.env`. The API **validates configuration at startup** and refuses to boot when something is missing or unsafe.

| Variable | Default | Notes |
|---|---|---|
| `NODE_ENV` | `development` | `production` enables strict checks |
| `PORT` | `3000` | |
| `DATABASE_URL` | — **required** | `postgresql://user:pass@host:5432/db?schema=public` |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allow-list of frontend origins |
| `FRONTEND_URL` | `http://localhost:5173` | Base of email links **and public invitation URLs** (`<FRONTEND_URL>/invite/<slug>`) |
| `JWT_ACCESS_SECRET` | — **required** | ≥ 32 chars, random. Never commit it |
| `JWT_ACCESS_TTL` | `15m` | Access-token lifetime |
| `INVITE_LINK_SECRET` | — **required** | ≥ 32 chars, random, **different** from `JWT_ACCESS_SECRET`. Signs guest invitation links; changing it invalidates every link already sent |
| `STORAGE_DRIVER` | `local` | `local` = files on disk under `UPLOAD_DIR`; `cloudinary` = signed uploads to Cloudinary (needed on hosts without a persistent disk) |
| `UPLOAD_DIR` | `uploads` | Folder (relative to `backend/`) for the local driver. Served read-only at `/uploads/*` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | | Required when `STORAGE_DRIVER=cloudinary` |
| `CLOUDINARY_FOLDER` | `inviteaura` | Folder prefix in your Cloudinary media library |
| `UPLOAD_MAX_MB` | `5` | Maximum image size |
| `RATE_LIMIT_PUBLIC` | `60` | Requests/minute/IP for viewing public invitations |
| `JWT_ISSUER` / `JWT_AUDIENCE` | `inviteaura-api` / `inviteaura-web` | Checked on every request |
| `REFRESH_TOKEN_TTL_DAYS` | `7` | Sliding lifetime of each refresh token |
| `SESSION_MAX_AGE_DAYS` | `30` | Absolute cap; after this the user must sign in again |
| `REFRESH_COOKIE_NAME` | `vv_rt` | |
| `COOKIE_SECURE` | `false` (dev), must be `true` in production | Cookie sent only over HTTPS |
| `COOKIE_SAMESITE` | `strict` | `none` only if the API and app are on different sites (requires `COOKIE_SECURE=true`) |
| `COOKIE_DOMAIN` | empty | e.g. `.example.com` when sharing across subdomains |
| `PASSWORD_RESET_TTL_MINUTES` | `30` | |
| `EMAIL_VERIFICATION_TTL_HOURS` | `24` | |
| `REQUIRE_EMAIL_VERIFICATION` | `true` | Customers must verify before signing in |
| `RATE_LIMIT_GLOBAL` | `120` | Requests/minute/IP per route |
| `RATE_LIMIT_AUTH` | `10` | Requests/minute/IP on login, register, password and verification endpoints |
| `TRUST_PROXY` | unset | Set (e.g. `1`) behind a reverse proxy so rate limits see the real client IP |
| `MAIL_TRANSPORT` | `console` | `console` = dev fallback (nothing sent), `smtp` = real delivery |
| `MAIL_FROM` | `InviteAura <no-reply@…>` | |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | | Required when `MAIL_TRANSPORT=smtp` |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | | Used **only** by `npm run db:seed` |
| `ADMIN_RESET_PASSWORD` | unset | `true` makes the seed reset an existing admin's password |

`backend/.env.test` holds non-secret values for the automated tests. Edit only its `DATABASE_URL` password.

### Email in development

- With `MAIL_TRANSPORT=console`, **nothing is sent**. The backend logs each message and its link in a box marked `THIS EMAIL WAS NOT SENT`.
- The console transport is **refused in production**.
- For real email, set `MAIL_TRANSPORT=smtp` and the SMTP variables. Mailtrap, Brevo, SendGrid SMTP and Gmail app passwords all work.
  - **Gmail:** turn on 2-Step Verification, create an App Password (Google Account → Security → App passwords), then use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`, `SMTP_USER` = your Gmail address, `SMTP_PASS` = the 16-letter app password without spaces, and put the same address in `MAIL_FROM`. Gmail allows roughly 500 emails a day.
  - Test it: `npm run mail:test -- you@example.com` sends one email and explains any login error.
  - On startup the backend logs `SMTP ready` or `SMTP check failed …`, so a wrong password is visible immediately. Restart the backend after editing `.env`.

## 4. Database migrations

```bash
cd backend
npx prisma migrate deploy     # apply committed migrations (first setup, CI, production)
npm run prisma:migrate        # dev: after editing schema.prisma, creates + applies a new migration
npm run db:seed               # 5 system categories, 21 starter templates, first admin (idempotent)
npx prisma studio             # browse data in the browser
```

- **Upgrading an existing installation:** `migrate deploy` applies `20261201120000_website_template_platform`, which converts existing data (old requests → template requests, delivered invitations → published websites, messages and RSVP replies kept). Run `npm run db:seed` afterwards: it adds the missing categories / templates and gives migrated templates a full website structure. Back up the database first.
- Prisma downloads its schema-engine binary the first time a CLI command runs. This needs internet access once.
- At runtime the app uses Prisma's Rust-free client with the `pg` driver adapter, so no query-engine binary is needed.
- Offline fallback: set `PRISMA_SCHEMA_ENGINE=js` to use Prisma's WASM schema engine, which `prisma.config.ts` supports. It is marked *unstable* by Prisma and can't introspect PostgreSQL through the adapter, so `migrate diff --from-empty` works but `migrate deploy` doesn't. In that case apply `prisma/migrations/*/migration.sql` with `psql`.

## 5. Frontend environment (`frontend/.env`, optional)

| Variable | Default | Notes |
|---|---|---|
| `VITE_API_URL` | empty | Leave empty in dev: Vite proxies `/api` to `http://localhost:3000`. In production set it only if the API is on another origin |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | Dev-server proxy target (process env, not `.env`) |

## 6. Troubleshooting

| Symptom | Fix |
|---|---|
| `Invalid environment configuration` on boot | Read the listed variables; usually `DATABASE_URL` or `JWT_ACCESS_SECRET` |
| `P1001: Can't reach database server` | Is PostgreSQL running? Check host, port and password in `DATABASE_URL` |
| Seed says `ADMIN_PASSWORD rejected` | The password needs 8+ chars with upper, lower and a number. Wrap it in quotes in `.env` if it contains `#` |
| Login always says "verify your email" | Open the link printed in the backend console, or set `REQUIRE_EMAIL_VERIFICATION=false` for local experiments |
| Signed out on every page reload | Open the app via `http://localhost:5173` (not `127.0.0.1`), and set `COOKIE_SECURE=false` on plain-HTTP dev |
| `429 Too many attempts` | The auth rate limit (10/min). Wait a minute or raise `RATE_LIMIT_AUTH` locally |
| Invitation page says "not found" | It must be **published** (editor → Publish website). Drafts and unpublished sites return 404 on purpose |
| "This photo is used on your invitation website" | Remove the image from the website fields first, save, then delete it |
| Port 3000 or 5173 in use | Change `PORT` (backend), or run `npm run dev -- --port 5174` and add that origin to `CORS_ORIGINS` |
