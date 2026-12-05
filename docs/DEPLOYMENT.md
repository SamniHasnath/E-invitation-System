# Deployment

> **Status:** this guide prepares a deployment. Nothing in this repository has been deployed to the services below; follow the steps and verify each one yourself.

## Recommended setup

| Part | Service | Why |
|---|---|---|
| Frontend (SPA + public invitation sites) | **Vercel** | Static hosting with SPA rewrites, can proxy `/api` to the backend |
| Backend (NestJS API) | **Render** web service (`render.yaml` included) | Simple Node hosting |
| Database | **Supabase PostgreSQL** | Free database that does not expire (Render's free Postgres does) |
| Images | **Cloudinary** (`STORAGE_DRIVER=cloudinary`) | Render's free instances have no persistent disk, so local uploads would be lost |

### Free-tier reality check (researched December 2026 — re-check before relying on it)

| Service | Free-tier limits that matter here |
|---|---|
| Render | Free web services **spin down after ~15 minutes idle** and take about a minute to wake (the first guest after a quiet period waits). 750 free instance-hours per month per workspace. No persistent disks. Free Postgres is 1 GB and **expires 30 days after creation**, so don't use it. Render's own docs say free instances aren't for production. |
| Supabase | 500 MB database, 2 active projects, **projects pause after one week of inactivity** (data kept; restore from the dashboard). No automatic backups on Free. |
| Vercel Hobby | Generous bandwidth for this app. Hobby has historically been **for personal, non-commercial use**. Sources conflict about a recent change to Vercel's fair-use page, so check the current Terms before running a paid service on Hobby (Pro is $20/seat/month). |
| Cloudinary | 25 monthly credits (1 credit ≈ 1 GB storage, 1 GB bandwidth or 1,000 transformations), no overage on Free. |

So a **free deployment is fine for a demo, portfolio or a low-traffic pilot**. For real customers, budget at least a paid Render instance (no cold starts) and a database plan with backups.

Sources: [Render free tier (2026)](https://www.runxbuild.com/blog/render-free/), [Render pricing 2026](https://temps.sh/blog/render-pricing-2026), [Supabase pricing (official)](https://supabase.com/pricing), [Supabase free-tier limits 2026](https://nayankyada.com/blog/supabase-pricing-2026-free-tier-limits-compute-costs-when-to-upgrade), [Vercel free plan limits 2026](https://formsubmit.app/blog/vercel-free-plan-limits), [Is Vercel free? (2026)](https://www.sofast.host/blog/is-vercel-free/), [Cloudinary pricing 2026](https://nayankyada.com/blog/cloudinary-pricing-2026-free-tier-limits-transformation-costs-when-to-upgrade).

---

## 0. Put the code on GitHub

Vercel and Render deploy from a Git repository. From the project root:

```bash
git init
git add .
git status          # check: no .env, .env.backup or .env.test listed — only .env.example
git commit -m "InviteAura"
git branch -M main
git remote add origin https://github.com/<you>/inviteaura.git   # create an empty repo on GitHub first
git push -u origin main
```

The root `.gitignore` ignores every `.env*` file except `.env.example`, plus `node_modules`, `dist` and `uploads`. If `git status` ever lists a real `.env` file, stop and fix `.gitignore` before committing — a pushed secret must be rotated, not just deleted.

## 1. Database — Supabase

1. Create a project and copy a connection string from **Connect**. Use the **Session pooler** string (port 5432, IPv4-friendly) and add `?sslmode=require`.
2. From your machine, apply migrations and seed once:
   ```bash
   cd backend
   DATABASE_URL="postgresql://...supabase...:5432/postgres?sslmode=require" npx prisma migrate deploy
   DATABASE_URL="..." ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='StrongPass2027' npm run db:seed
   ```
   PowerShell: `$env:DATABASE_URL="..."; npx prisma migrate deploy`.
3. Future releases: run `npx prisma migrate deploy` against the same URL before or while deploying. Never edit tables by hand; add a migration with `npm run prisma:migrate` locally.

## 2. Images — Cloudinary

Create a free account, then copy **Cloud name**, **API key** and **API secret** from the dashboard. The backend signs uploads itself; no upload preset is needed.

> The Cloudinary driver (`backend/src/uploads/uploads.service.ts`) uses Cloudinary's documented signed-upload REST API. It was **not exercised against a live Cloudinary account** during development (no credentials were available). Upload one image after deploying to confirm it works.

## 3. Backend — Render

`render.yaml` (repository root) describes the service. In Render choose **New → Blueprint**, pick the repo, then fill the secret values it asks for:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Supabase session-pooler URL with `?sslmode=require` |
| `JWT_ACCESS_SECRET`, `INVITE_LINK_SECRET` | two different 64-byte random strings |
| `FRONTEND_URL` | `https://<your-app>.vercel.app` — public invitation links are built from it |
| `CORS_ORIGINS` | same as `FRONTEND_URL` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | from Cloudinary |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | any SMTP provider (production refuses the console mail fallback) |

Already set by the blueprint: `NODE_ENV=production`, `STORAGE_DRIVER=cloudinary`, `MAIL_TRANSPORT=smtp`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=strict`, `TRUST_PROXY=1`. Build: `npm ci --include=dev && npm run build` (dev dependencies hold the Nest and Prisma CLIs), start: `npm run start:prod`, health check: `/api/health`.

## 4. Frontend — Vercel

1. **New Project** → import the repo → **Root Directory: `frontend`** (framework: Vite; build `npm run build`; output `dist`).
2. Keep the API on the **same site** as the SPA so the refresh cookie stays first-party (`SameSite=Strict`). Browsers increasingly block third-party cookies, so a SPA on `vercel.app` calling `onrender.com` directly would lose sessions. Edit `frontend/vercel.json` and add the proxy rewrites **above** the SPA fallback, using your Render URL:
   ```json
   {
     "rewrites": [
       { "source": "/api/:path*", "destination": "https://<your-api>.onrender.com/api/:path*" },
       { "source": "/uploads/:path*", "destination": "https://<your-api>.onrender.com/uploads/:path*" },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```
   Leave `VITE_API_URL` **empty**.
3. *Alternative (not recommended):* call the API cross-site. Set `VITE_API_URL=https://<your-api>.onrender.com` at build time, and on the backend set `COOKIE_SAMESITE=none` and `CORS_ORIGINS=https://<your-app>.vercel.app`.

## 5. Public invitation URLs

Invitation websites live at `https://<frontend-domain>/invite/<slug>`, and personal guest links add `?g=<token>`. Both are produced by the backend from `FRONTEND_URL`, so after attaching a custom domain, **update `FRONTEND_URL` and `CORS_ORIGINS`** and redeploy the backend. Old `/i/<token>` links keep working (they redirect).

## 5b. Demo logins (optional, for demos and portfolios)

Gives visitors one-click sign-in as a **customer** and as an **admin** without registering.

1. Seed the two demo accounts. You can run this again whenever you like: it resets their passwords and re-enables them.
   ```bash
   cd backend
   DATABASE_URL="..." SEED_DEMO_ACCOUNTS=true SEED_SKIP_ADMIN=true npm run db:seed
   ```
   PowerShell: `$env:SEED_DEMO_ACCOUNTS="true"; $env:SEED_SKIP_ADMIN="true"; npm run db:seed`.
2. In Vercel (or `frontend/.env` locally) set `VITE_DEMO_LOGIN=true` and redeploy. The login page then shows a **Demo access** box.

| Role | Email | Password |
|---|---|---|
| Customer | `demo-customer@inviteaura.app` | `DemoCustomer2026` |
| Admin | `demo-admin@inviteaura.app` | `DemoAdmin2026` |

To use other credentials, set `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` / `DEMO_CUSTOMER_EMAIL` / `DEMO_CUSTOMER_PASSWORD` when seeding, **and** the matching `VITE_DEMO_*` variables in the frontend.

> These credentials are public. Anyone can sign in as the demo admin, so they can edit templates and disable customers. Don't enable demo logins on a deployment that holds real customer data, and re-run the seed if a visitor changes a demo password.

## 6. Production checklist

- [ ] `NODE_ENV=production` (enforces secure cookies and real SMTP)
- [ ] Fresh secrets in the host's secret store; `.env` files never committed
- [ ] `npx prisma migrate deploy` run against production; seed run once; `ADMIN_PASSWORD` removed from env afterwards
- [ ] `STORAGE_DRIVER=cloudinary` on hosts without persistent disk; test one upload
- [ ] `FRONTEND_URL` / `CORS_ORIGINS` set to the exact public origin
- [ ] Health check `GET /api/health` passing
- [ ] Security headers at the static host (CSP allowing `fonts.googleapis.com`, `fonts.gstatic.com`, `res.cloudinary.com`, and `maps.google.com` frames; HSTS; `Referrer-Policy`)
- [ ] More than one API instance → move rate limiting to Redis
- [ ] Backups: enable on a paid database plan, or schedule `pg_dump`

## Self-hosting alternative (single server, Nginx)

```nginx
server {
  listen 443 ssl http2;
  server_name app.example.com;
  root /var/www/inviteaura/frontend/dist;
  location /api/     { proxy_pass http://127.0.0.1:3000; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }
  location /uploads/ { proxy_pass http://127.0.0.1:3000; }
  location /         { try_files $uri /index.html; }
}
```
With a persistent disk, `STORAGE_DRIVER=local` is fine (back up `UPLOAD_DIR`).
