# Kavi Solutions

A premium one-page agency website for **Kavi Solutions**, built with **Next.js 16**, **Tailwind CSS 4**, **Framer Motion** and **Three.js** (the interactive fellowship orbit map and scroll-driven character story). Dark, animated and production-ready.

The repository contains both apps:

- **`app/`** — the Next.js 16 marketing site (public pages, login, admin panel)
- **`api/`** — the NestJS backend (PostgreSQL + Drizzle, Better Auth, MinIO uploads)

The frontend keeps calling `/api/*` on its own origin; Next.js proxies those
requests to the backend via the `BACKEND_URL` rewrite in `next.config.ts`.

## Public and private surfaces

- **Public** — the marketing pages (`/`, `/web`, `/mobile`, `/product`,
  `/fellowship`, `/survey`, `/financial`, `/government`, `/farms`, etc.) and
  their enquiry forms. Nothing about leads or internal notes is exposed here.
- **Private** — `/admin` and its companion consoles (`/admin/leads`,
  `/admin/fellowship`, `/admin/programme`). Admin-only routes are guarded by the
  backend, not just hidden in the UI.

`/admin/leads` is the unified **lead inbox**. Every public enquiry form writes
one row to the `leads` table (in addition to its existing email / registry), and
the admin console groups them under service tabs: Survey, Fellowship, Financial,
Government, Farms, Gurukulam and General contact. Each lead can be searched,
filtered, exported as CSV, assigned a pipeline status and annotated with
internal notes. Lead capture is best-effort: a database outage never blocks a
visitor's form submission.

## Sections

1. **Web** — web development services
2. **Mobile** — native & cross-platform apps
3. **Product** — digital product design & MVP sprints
4. **Digital Marketing** — SEO, paid ads & growth
5. **Fellowship** — the 11-month Kavi Fellowship programme
6. **AI & Blockchain** — production AI and auditable chain systems
7. **Who we are (Team)** — the people behind the studio

Public pages also include `/projects`, `/team`, `/ai-blockchain`, `/gurukulam`
(the proposed long-term learning/earning pathway), `/fellowship/support`
(scholarship and equipment pledges) and `/verify` (certificate verification by
ID, also reachable as `/verify/<id>` from a printed QR code). `/admin` covers
team, roles, teams, projects, certificates, the social-agent image calendar and
settings. `/admin/fellowship` runs admissions to alumni; `/admin/programme` runs
college outreach, content, customer care, fees, intern stipends, client work,
placements, donations and Gurukulam leads.

`social-agent/` is a small Fastify sidecar for scheduled social posts: import a
year of images from Google Drive, assign one per day, let a vision model write
the caption, and publish to LinkedIn/Facebook/Instagram after Telegram
approval. See [`docs/social-agent.md`](docs/social-agent.md). The admin panel
talks to it through `/api/admin/social/*`; the sidecar is optional and the rest
of the site runs without it.

`/survey` (Survey & Research Solutions) is a separate frontend
([`kavi-solutions/kavi-survey-research`](https://github.com/kavi-solutions/kavi-survey-research))
with its **own deployment of the same NestJS API** and the **same PostgreSQL
database**. The two API deployments do not depend on each other: the main app
can be down while survey runs, and survey can be down while the main app runs.
The shared database is the remaining single point of failure. Service cards are
managed from **Admin → Survey services** (`/admin?section=survey`). See
[`docs/survey-page.md`](docs/survey-page.md).
The public service pages (`/web`, `/mobile`, `/product`, `/marketing`,
`/ai-blockchain`, `/survey`, `/financial`, `/government`, `/farms`,
`/gurukulam`) are **published**. Any of them can be hidden from
**Settings → Live pages** in the admin panel; the switch takes effect
immediately, removes the link from the desktop/mobile navigation and footer,
and makes the route return 404. No rebuild or redeploy is needed. See
[`docs/survey-page.md`](docs/survey-page.md),
[`docs/survey-handover.md`](docs/survey-handover.md),
[`docs/survey-roadmap.md`](docs/survey-roadmap.md) and
[`docs/survey-templates.md`](docs/survey-templates.md),
[`docs/financial-page.md`](docs/financial-page.md),
[`docs/government-page.md`](docs/government-page.md) and
[`docs/farms-page.md`](docs/farms-page.md) for content and compliance notes.
Internal proposals for the content engine and the talent marketplace are in
[`docs/content-engine.md`](docs/content-engine.md) and
[`docs/talent-marketplace.md`](docs/talent-marketplace.md). The internal
government-portal tracker is
[`docs/government-portals.xlsx`](docs/government-portals.xlsx).
The fellowship programme is documented in
[`docs/fellowship-page.md`](docs/fellowship-page.md) and
[`docs/fellowship-curriculum.md`](docs/fellowship-curriculum.md). The operational
registers for outreach, content, care, fees, stipends, client work, placements,
donations and Gurukulam are in
[`docs/programme-operations.md`](docs/programme-operations.md). Legal and
FSSAI research notes for the farms/licensing work are in
[`docs/legal-registration.md`](docs/legal-registration.md).

## Local development

Pull runtime env from Env Manager (see [`docs/env-manager.md`](docs/env-manager.md)),
then run the backend first (see `api/README.md`):

```bash
npm run env:pull:local
npm install --prefix app
npm run dev        # root script -> npm --prefix app run dev
```

For a populated local UI, run the API seed once after migrating:

```bash
npm run db:seed       # baseline roles, teams, admins, settings
npm run db:seed:demo  # demo team, projects, certificates, surveyors + page switches
```

The demo seed is local/QA only: every row has a `demo-` ID or a reserved
`9xxx` certificate serial, and it is safe to re-run.

Optional social-agent sidecar (admin image calendar):

```bash
npm install --prefix social-agent
cp social-agent/.env.example social-agent/.env   # fill in
npm run dev:social                               # :2607
```

Prefer containers? A full local stack (web, survey and career frontends, API,
Postgres, MinIO and optional social-agent) is documented in
[`docs/docker-local.md`](docs/docker-local.md):

```bash
git clone https://github.com/kavi-solutions/kavi-survey-research ../survey  # survey frontend, sibling repo
git clone https://github.com/kavi-solutions/career ../career                # career frontend, sibling repo
git clone https://github.com/kavi-solutions/kavi-ui ../kavi-ui             # shared @kavi/ui components (career dep)
docker compose up --build                 # web :2600, survey :2603, career :2608, API :2601
```

Full local/production map: [`docs/ports.md`](docs/ports.md).

Local host ports are reserved in one block, **2600–2699**:

| Service | Local port |
| --- | --- |
| Web (bare-metal and Docker) | `2600` |
| Main API | `2601` |
| Survey API | `2602` |
| Survey frontend | `2603` |
| Postgres | `2604` |
| MinIO API / console | `2605` / `2606` |
| Social agent | `2607` |
| Career frontend | `2608` |

Production keeps its own ports (`:3111` web, `:3200` API, `:3201` survey API,
`:3004` survey, `:3300` social agent); only local defaults changed.

Open http://localhost:2600 for both the compose stack and the bare-metal dev
server. `.env.local` must contain `BACKEND_URL` (default
`http://localhost:2601`). If `BACKEND_URL` is unset there is no proxy and
`/api/*` returns 404 — that is intentional so a misconfigured production build
fails loudly instead of silently hitting the wrong origin.

### Auth

Auth is **Better Auth** (email/password + Google OAuth) served by the backend at
`/api/auth/*`. The session cookie is first-party because of the same-origin
proxy. Admin access is decided by `user.role = "admin"` or the `ADMIN_EMAILS`
allowlist on the backend; the UI only reflects it. Google OAuth setup and
redirect URIs are documented in [`docs/google-sign-in.md`](docs/google-sign-in.md).

## Production build

```bash
npm run build
npm start
```

## Auto-deploy on merge to `main`

Every push (including merged PRs) to `main` triggers
`.github/workflows/deploy.yml`, which SSHes into the VPS and runs
`deploy/deploy.sh` there. The workflow can also be run manually from the
Actions tab (`workflow_dispatch`).

On the VPS the deploy does:

1. `git fetch` + `git reset --hard origin/main` (GitHub `main` is the source of truth)
2. syncs the separate survey repo (latest `main`) into `/var/www/kavi-survey`, the career repo into `/var/www/kavi-career` and the shared UI library into `/var/www/kavi-ui`, beside the main checkout
3. `npm ci` (falls back to `npm install`) and `npm run build` for API, app, survey and career
4. `pm2 startOrReload ecosystem.config.js` + `pm2 save`
5. health checks for `:3200` (main API), `:3201` (survey API), `:3111` (main web), `:3004/survey` (survey frontend) and `:3005/career` (career frontend)

Before building, `deploy/deploy.sh` pulls the runtime env from Env Manager
(`kavi-solutions-be/be-production` and `kavi-solutions/fe-production`) and
writes `api/.env` + `app/.env.production`. Tokens live outside the repo in
`~/.config/kavi/`; see [`docs/env-manager.md`](docs/env-manager.md) and
[`docs/production-credentials.md`](docs/production-credentials.md) for the full
production credentials inventory and rotation steps. Set
`ENV_PULL=0` only for an emergency fallback to the existing files.

`deploy/deploy.sh` deploys the main apps, the survey frontend/API, the career
frontend and, when `social-agent/.env` exists, the social-agent sidecar: it
installs, migrates (`api/npm run db:migrate`), builds and reloads
`kavi-solutions-be` (:3200), `kavi-solutions-survey-be` (:3201), the Next.js
site `kavi-solutions` (:3111), the survey frontend `kavi-survey` (:3004), the
career frontend `kavi-career` (:3005) and `kavi-social-agent` (:3300).
nginx must have the `/survey`, `/survey-api/`, `/career` and `/career-api/`
locations from `deploy/nginx.conf`; CI does not reload nginx, so install that
change once on
the server with `sudo nginx -t && sudo systemctl reload nginx`. Next.js
rewrites are baked in at build time, so
`BACKEND_URL` must be set for the build and the running process; the script
exports it (default `http://127.0.0.1:3200`) and `ecosystem.config.js` passes it
to PM2. Database migrations live in `api/src/db/drizzle/migrations`.

Ignored files (`.env.local`, `node_modules`, `.next`) are preserved.

**One-time setup (already done):** a dedicated deploy keypair is authorized on
the VPS and its private key is stored as the `DEPLOY_SSH_KEY` GitHub Actions
secret. To rotate it:

```bash
ssh-keygen -t ed25519 -N "" -C "gha-kavi-solutions-deploy" -f ~/.ssh/gha_kavi
ssh ubuntu@129.225.126.53 "echo '$(cat ~/.ssh/gha_kavi.pub)' >> ~/.ssh/authorized_keys"
gh secret set DEPLOY_SSH_KEY -R kavisolutions/kavisolutions < ~/.ssh/gha_kavi
```

## Deploy to VPS (Nginx + PM2)

Files in `deploy/`:

- `deploy/nginx.conf` — Nginx reverse proxy config (HTTP→HTTPS redirect, SSL, gzip, static caching)
- `deploy/deploy.sh` — one-shot deploy script
- `app/ecosystem.config.js` — web on port 3111; `api/ecosystem.config.js` — main API :3200 and survey API :3201; `survey/ecosystem.config.js` — survey frontend :3004; `career/ecosystem.config.js` — career frontend :3005; `social-agent/ecosystem.config.js` — sidecar :3300

### Steps

1. **On your VPS**, clone/copy this repo (e.g. to `/home/deploy/kavi-solutions`).
2. Install Node 20.19+ (required by Next.js 16) and PM2:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs
   sudo npm i -g pm2
   ```
3. Deploy:
   ```bash
   ./deploy/deploy.sh
   pm2 status
   ```
4. Configure Nginx:
   ```bash
   sudo cp deploy/nginx.conf /etc/nginx/sites-available/kavi-solutions
   sudo ln -s /etc/nginx/sites-available/kavi-solutions /etc/nginx/sites-enabled/
   sudo nginx -t && sudo systemctl reload nginx
   ```
5. Enable HTTPS (once DNS points at the VPS):
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d kavisolutions.in -d www.kavisolutions.in
   ```

Update the `server_name` and cert paths in `deploy/nginx.conf` to match your actual domain.
### CI/CD details

- Push to `main` runs `.github/workflows/deploy.yml`
- SSH target comes from repo variables `DEPLOY_HOST` / `DEPLOY_USER`
  (currently `129.225.126.53` / `ubuntu`), key from the `DEPLOY_SSH_KEY` secret
- The workflow resets the checkout to `origin/main` while preserving runtime
  `.env` files (`.env.production`, `api/.env`) and then runs
  `deploy/deploy.sh --no-pull`, which builds and reloads the main web, main
  API, survey frontend/API and career frontend PM2 apps
- Career frontend source is cloned to `/var/www/kavi-career` using
  `CAREER_REPO_TOKEN`; when that secret is unset the workflow reuses
  `SURVEY_REPO_TOKEN`. If neither can read the private career repo, the deploy
  logs a warning and skips the career build instead of failing the main site
