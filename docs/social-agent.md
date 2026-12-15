# Social agent (image calendar)

The social-agent sidecar turns a folder of images into a scheduled posting
calendar. Each image has a date; on that date the service looks at the photo,
writes platform-specific captions, and sends the draft for Telegram approval
(or publishes immediately if auto-publish is enabled).

It lives in [`social-agent/`](../social-agent) and is managed from
**Admin → Social agent**.

## Flow

```
Google Drive folder ──import──> social-agent SQLite (media_plan: image + date)
                                         │
                              cron (08:30 Asia/Kolkata)
                                         │
                              vision model describes the image
                                         │
                         LLM writes LinkedIn / Facebook / Instagram copy
                                         │
                       Telegram draft with Approve / Reject / Regenerate
                                         │
                              publish to connected platforms
```

The import is a one-time download. Drive is not contacted by the daily job, so
a quota error or a moved folder cannot break publishing.

## 1. Environment

`social-agent/.env` — start from `social-agent/.env.example`:

```bash
PORT=3300
HOST=127.0.0.1
PUBLIC_BASE_URL=https://kavisolutions.in
PUBLIC_MEDIA_BASE_URL=https://kavisolutions.in/social-media
ENCRYPTION_KEY=...          # openssl rand -hex 32
ADMIN_TOKEN=...             # openssl rand -hex 24
DATABASE_PATH=./data/app.db
PUBLIC_MEDIA_DIR=./data/public
TZ=Asia/Kolkata

ENABLE_MEDIA_SCHEDULER=true
MEDIA_POST_SCHEDULE=30 8 * * *
MEDIA_AUTO_PUBLISH=false
```

`api/.env` gets the matching bridge values:

```bash
SOCIAL_AGENT_URL=http://127.0.0.1:3300
SOCIAL_AGENT_ADMIN_TOKEN=<same as social-agent ADMIN_TOKEN>
```

The browser never receives the token; the NestJS API proxies every admin call.

## 2. Google Drive access

Recommended: a service account.

1. In Google Cloud Console create/select a project.
2. Enable **Google Drive API**.
3. Create a **service account**, then create a JSON key.
4. Share the Drive folder with the service account email (`...iam.gserviceaccount.com`)
   as **Viewer**.
5. Point the sidecar at the key — one of:

```bash
GOOGLE_SERVICE_ACCOUNT_FILE=/etc/kavi/google-drive.json
# or
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}
# or
GOOGLE_SERVICE_ACCOUNT_EMAIL=...@....iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY_BASE64=...   # base64 of the PEM key (newlines survive .env)
```

For a folder shared as **Anyone with the link**, a plain API key also works:

```bash
GOOGLE_API_KEY=...
```

Supported folder URL shapes:

```
https://drive.google.com/drive/folders/<id>
https://drive.google.com/drive/u/0/folders/<id>
<bare-folder-id>
```

Subfolders are walked up to four levels; only `image/*` files are imported.

## 3. Dates

One image per day. Dates come from, in order:

1. The filename: `2026-01-15.jpg`, `2026_01_15.jpg`, `15-01-2026.jpg`.
2. The **Start date** in the import form (or `--start`), then one image per day
   for files with no date. Days that already have an image are skipped.

A date in the filename wins even if it is in the past. If a folder uses dates
from an old year and you want it scheduled forward, remove/rename the dates or
import with filenames that have no date.

Re-importing the same folder updates the existing rows (matched by Drive file
ID) and keeps the date an editor moved, so a re-sync is safe.

## 4. Caption generation

`VISION_PROVIDER` auto-detects `GEMINI_API_KEY`, `OPENAI_API_KEY` or
`CLOUDFLARE_API_TOKEN`. The vision model writes a short description, cached in
`media_plan.description`; the text model then writes one caption per platform
using the existing brand voice (`BRAND_NAME`, `BRAND_AUDIENCE`, `BRAND_TONE`).

If vision is unavailable, the optional **topic hint** (per image) or the
filename is used as the topic instead. Captions still work; they just have less
to go on.

## 5. Scheduler

`ENABLE_MEDIA_SCHEDULER=true` registers a daily cron at `MEDIA_POST_SCHEDULE`.

- Picks the earliest `planned` row with `scheduled_date <= today`.
- Older rows beyond `MEDIA_CATCHUP_DAYS` are marked `missed` (default 7 days).
- Creates the draft and sends the Telegram approval message with the image.
- `MEDIA_AUTO_PUBLISH=true` publishes right after drafting, without waiting.
- `MEDIA_MAX_PER_RUN` controls how many missed days are caught up in one run.

`ENABLE_SCHEDULER` (the old topic-pool job) is independent and can stay off.

## 6. Admin panel

**Admin → Social agent** follows the same layout as the Arkasodhara social
agent:

- **Overview** — connection cards for Meta, Facebook, Instagram, LinkedIn and
  Telegram; Meta App ID / App Secret form with a live Meta check; redirect URI
  copy button; setup guide and requested permissions.
- **Queue** — scheduled image calendar with Drive import, manual upload, date
  and topic edits, Draft now, Skip / Restore, Delete, Run due, and the pending
  drafts awaiting approval.
- **Posted** — published, failed, partial and rejected posts with per-platform
  filters and live-post links when the platform returns one.
- **Facebook / Instagram / LinkedIn** — per-platform account status, pending
  drafts and history.

Meta credentials saved in the Overview tab are encrypted in the sidecar's
SQLite database and override `META_APP_ID` / `META_APP_SECRET` from `.env`.
The sidecar exposes only the admin API and tags; the browser still talks to the
NestJS proxy.

### Meta app setup (required before Connect)

If Meta shows `Invalid Scopes: pages_manage_posts, pages_read_engagement,
instagram_basic, instagram_content_publish`, the app is missing the Page /
Instagram use cases or their permissions. The redirect URI and code are not the
problem. Check the app in this order:

1. **App type must be Business**, with both use cases added:
   - **Manage everything on your Page**
   - **Manage messaging and content on Instagram** — for Instagram choose
     **API setup with Facebook login**, not **API setup with Instagram login**.
     The Instagram-login setup uses the `instagram_business_*` permission family
     and different endpoints, so Facebook Connect rejects these scopes.

2. **Enable all six permissions** on those use cases:
   - `pages_show_list`
   - `pages_read_engagement`
   - `pages_manage_posts`
   - `instagram_basic`
   - `instagram_content_publish`
   - `business_management`

3. **Add the exact redirect URI** under Facebook Login for Business → Settings
   → Client OAuth Settings → Valid OAuth Redirect URIs:

   ```
   https://kavisolutions.in/auth/meta/callback
   ```

   It must be `https`, with no trailing slash or query string, and must not be
   added only under the Instagram-login settings.

4. **Configure App settings → Basic**: app domain `kavisolutions.in`, Privacy
   Policy URL `https://kavisolutions.in/privacy`, Terms of Service URL
   `https://kavisolutions.in/terms`. Switch the app to **Live** before clients
   without an app role connect.

5. **Prepare the accounts**: Instagram must be a Business or Creator account
   linked to the Facebook Page, and the connecting user needs the Page Content
   task (or full control).

App Admins, Developers and Testers can connect with Standard Access without App
Review. App Review is only required for clients who do not have a role on the
Meta app. If Meta still rejects the scopes after the use cases show them as
enabled, create a Facebook Login for Business configuration and switch the login
URL from `scope=` to its `config_id=`.

### Multiple accounts

**Admin → Social agent → Overview → Accounts** is the account list. Each row is
one client or brand:

1. Click **Add account**, type the account name and confirm.
2. The new row expands. Use **Connect Meta** for the Facebook Page and its
   linked Instagram account, then connect LinkedIn and YouTube separately.
3. Missing platforms stay marked **Pending**; connected platforms show a green
   chip and the provider name and ID underneath.
4. **Manage** reopens the row to rename the account, add another platform
   account, or disconnect a single platform.
5. Deleting a row removes every platform account connected under it.

Every platform can hold multiple accounts per row:

- **Facebook / Instagram**: one Meta OAuth returns every Page and its linked
  Instagram Business account.
- **LinkedIn**: run Connect again with another LinkedIn member to add them.
- **YouTube**: connect each Google account; every channel is stored separately.

Existing installs are migrated into a row named **Main account** on first start;
rename it from **Manage**.

Scheduled posts broadcast to **all connected accounts** for each selected
platform, across every row. YouTube requires a video asset; image-only posts
cannot publish to YouTube.

Connect links live on the sidecar origin:

```
/auth/meta
/auth/linkedin
/auth/youtube
```


## 7. Deployment

`deploy/deploy.sh` builds and reloads both apps and, when `social-agent/.env`
exists, also builds the sidecar and starts PM2 app `kavi-social-agent` on
`:3300`. Without that file it skips the sidecar so a fresh checkout still
deploys the website.

The sidecar uses `social-agent/ecosystem.config.cjs` because the package is an
ES module. The deploy script also syncs `SOCIAL_AGENT_URL` and
`SOCIAL_AGENT_ADMIN_TOKEN` into `api/.env` from the sidecar's `ADMIN_TOKEN`
after every Env Manager pull, so the bridge survives deploys even though the
sidecar project is not stored in Env Manager yet.

Nginx exposes the images publicly at `/social-media/` (see
`deploy/nginx.conf`), because Instagram publishing requires an HTTPS image URL.
The rest of the sidecar stays on `127.0.0.1`. Reinstall the nginx site once
after this change:

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/kavisolutions
sudo nginx -t && sudo systemctl reload nginx
```

The nginx config proxies `/auth/` and `/telegram/` to the sidecar, so the OAuth
callback URLs and the Telegram webhook can live on the main domain. Set the
platform redirect URLs to:

```
https://kavisolutions.in/auth/linkedin/callback
https://kavisolutions.in/auth/meta/callback
```

Telegram approval needs a public webhook for the buttons to work:

```bash
SECRET=$(openssl rand -hex 16)
curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook?url=https://kavisolutions.in/telegram/webhook/$SECRET&secret_token=$SECRET"
```

Add `TELEGRAM_WEBHOOK_SECRET=$SECRET` to `social-agent/.env` and restart. Without
the webhook, drafts can still be approved from the admin panel.

## 8. API

All sidecar admin endpoints require `x-admin-token`. The Kavi API wraps them
under `/api/admin/social/*` with the normal admin session guard.

| Sidecar | Kavi proxy | Purpose |
|---|---|---|
| `GET /admin/status` | `GET /api/admin/social/status` | health, counts, scheduler config |
| `GET /admin/ui/state` | `GET /api/admin/social/state` | combined state for the admin UI |
| `GET /admin/settings/meta` | `GET /api/admin/social/settings/meta` | Meta credential status |
| `POST /admin/settings/meta` | `POST /api/admin/social/settings/meta` | verify and save Meta credentials |
| `GET /admin/media` | `GET /api/admin/social/media` | list by month/status |
| `POST /admin/media/import/drive` | `POST /api/admin/social/media/import/drive` | start import job |
| `GET /admin/media/import/:id` | `GET /api/admin/social/media/import/:id` | job progress |
| `POST /admin/media/upload` | `POST /api/admin/social/media/upload` | single image upload |
| `PATCH /admin/media/:id` | `PATCH /api/admin/social/media/:id` | date, hint, skip |
| `DELETE /admin/media/:id` | `DELETE /api/admin/social/media/:id` | remove image |
| `POST /admin/media/:id/draft` | `POST /api/admin/social/media/:id/draft` | draft now |
| `POST /admin/media/run-due` | `POST /api/admin/social/media/run-due` | run scheduler now |
| `GET /admin/posts` | `GET /api/admin/social/posts` | recent drafts |
| `POST /admin/publish/:id` | `POST /api/admin/social/publish/:id` | publish a draft |
| `POST /admin/reject/:id` | `POST /api/admin/social/reject/:id` | reject a pending draft |
| `DELETE /admin/posts/:id` | `DELETE /api/admin/social/posts/:id` | delete a draft and free its image |

## 9. Social planner

**Admin → Social planner** (`/admin/social-planner`) is the Arkasodhara-style
content planner: calendar, topic series and festival posts with two Telegram
approval bots.

It is separate from the image-calendar sidecar:

- Planner data lives in PostgreSQL tables (`social_series`, `social_calendar`,
  `social_festivals`, `social_approvals`, …) added by migration
  `0032_social_planner.sql`; `0033_social_planner_accounts.sql` adds the
  `connection_ids` target columns.
- Publishing reuses the social-agent's connected LinkedIn / Facebook /
  Instagram accounts through the sidecar's `/admin/publish-direct` endpoint.
- Missing images are generated on demand by the sidecar
  (`/admin/generate-image`) using the configured image provider.
- Script generation uses `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN`, or an
  OpenAI-compatible endpoint via `SCRIPT_PRIMARY_URL` / `SCRIPT_PRIMARY_KEY`.

**Account targeting:** the Add day, New topic series and New festival post forms
have a **Publish to** selector. **All accounts** (default) publishes to every
connected account for the chosen platforms. Uncheck it and pick named accounts
from Social agent → Overview → Accounts to limit that item; the calendar shows
`Accounts: <names>` instead of `Accounts: All`. Empty `connection_ids` means All,
so items created before this change keep publishing everywhere. Publishing to a
selected account that has no connected platform account fails with
`No <platform> account is connected for the selected account group`.

Required API values:

```bash
FEATURE_SOCIAL=true
SOCIAL_TIMEZONE=Asia/Kolkata
SOCIAL_PUBLIC_URL=https://kavisolutions.in
SOCIAL_AGENT_URL=http://127.0.0.1:3300
SOCIAL_AGENT_ADMIN_TOKEN=<social-agent ADMIN_TOKEN>
```

Optional two-bot approvals:

```bash
TELEGRAM_LINKEDIN_BOT_TOKEN=
TELEGRAM_LINKEDIN_CHAT_ID=
TELEGRAM_LINKEDIN_WEBHOOK_SECRET=
TELEGRAM_VIDEO_BOT_TOKEN=
TELEGRAM_VIDEO_CHAT_ID=
TELEGRAM_VIDEO_WEBHOOK_SECRET=
```

Webhook URLs:

```
https://kavisolutions.in/api/telegram/social-planner/linkedin/<secret>
https://kavisolutions.in/api/telegram/social-planner/video/<secret>
```

YouTube publishing is not wired to the Kavi sidecar yet; the planner UI only
offers LinkedIn, Facebook and Instagram.

## 10. Troubleshooting


| Symptom | Check |
|---|---|
| Meta login shows “Invalid Scopes” | Business app with Page + Instagram-Facebook-login use cases and all six scopes enabled; see §6 Meta app setup |
| Drive import 403 | Folder shared with the service account? Drive API enabled? |
| Import job fails immediately | `GOOGLE_SERVICE_ACCOUNT_FILE` readable by the PM2 user |
| No captions from the photo | `VISION_PROVIDER` is `none` or the provider key is missing |
| Instagram publish fails | Image aspect outside 4:5–1.91:1; set `MEDIA_IMAGE_ASPECT=portrait` |
| Admin panel says unreachable | `SOCIAL_AGENT_URL`, PM2 `kavi-social-agent`, `curl :3300/health` |
| nginx 413 on upload | `client_max_body_size 25m` in the server block |
| Telegram buttons do nothing | Webhook URL/secret set and publicly reachable |

## 10. Security

- Drive credentials and platform tokens stay on the server; tokens are
  encrypted at rest with `ENCRYPTION_KEY`.
- The sidecar binds to `127.0.0.1`; only `/media/` is public.
- The admin panel never sees `SOCIAL_AGENT_ADMIN_TOKEN`.
- Back up both `social-agent/data/app.db` and `social-agent/data/public/` —
  deleting the media folder breaks drafts that reference those files.
