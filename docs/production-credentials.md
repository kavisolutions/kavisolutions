# Production credentials & secrets

Inventory of every credential the Kavi Solutions stack needs, where it lives,
and how to rotate it. **No secret values are stored in this repository.**
Production values live in Env Manager (`kavi-solutions-be/be-production`,
`kavi-solutions/fe-production`) and are pulled onto the VPS during deploy;
local values live in `kavi-solutions-be/be-local` and `api/.env` (gitignored).

Related docs: [`env-manager.md`](env-manager.md), [`ports.md`](ports.md).

## Where things live

| Credential | Stored in | Used by |
| --- | --- | --- |
| Runtime API env (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `S3_*`, `EMAIL_PLATFORM_*`, `SMTP_*`, `GOOGLE_*`) | Env Manager `kavi-solutions-be/be-production` (+ `be-local`) → `/var/www/kavi-solutions/api/.env` on server | `kavi-solutions-be` (:3200), `kavi-solutions-survey-be` (:3201) |
| Runtime web env (`BACKEND_URL`, `NODE_ENV`, `PORT`) | Env Manager `kavi-solutions/fe-production` (+ `fe-local`) → `/var/www/kavi-solutions/app/.env.production` | `kavi-solutions` web (:3111) |
| Env Manager deploy tokens (read-only) | `~/.config/kavi/env-manager-be.token`, `~/.config/kavi/env-manager-fe.token` (0600) on dev machine and `/home/ubuntu/.config/kavi/` on VPS | `scripts/env-manager.sh pull/check` |
| GitHub Actions SSH key | Local `~/.ssh/gha_kavi` (private) + public key appended to `/home/ubuntu/.ssh/authorized_keys` on VPS | deploy workflows |
| GitHub Actions known-host line | GitHub secret `DEPLOY_HOST_KEY` | deploy workflows |
| Private repo read token | GitHub secret `SURVEY_REPO_TOKEN`; career clone falls back to it or uses optional `CAREER_REPO_TOKEN` | main deploy workflow |
| Email platform API key (`ep_...`) | Env Manager `kavi-solutions-be/be-production` as `EMAIL_PLATFORM_API_KEY` (secret flag) | `api/src/_shared/mailer.ts` |
| Git state on server | Managed by deploy workflow; never committed or copied from local `.env` | – |

## Production environment variables (names only)

`kavi-solutions-be/be-production` — 26 keys:

- Auth/core: `NODE_ENV`, `PORT`, `DATABASE_URL`, `BETTER_AUTH_SECRET`,
  `BETTER_AUTH_URL`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `ADMIN_EMAILS`
- Google OAuth: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- Storage (MinIO/S3): `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`,
  `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_FORCE_PATH_STYLE`, `S3_PUBLIC_URL`
- Mail recipients: `CONTACT_EMAIL`, `FINANCIAL_EMAIL`
- Email platform (primary mail transport): `EMAIL_PLATFORM_URL`,
  `EMAIL_PLATFORM_API_KEY`, `EMAIL_FROM`
- SMTP fallback (used only if email-platform URL/key unset): `SMTP_HOST`,
  `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`

`kavi-solutions/fe-production` — `BACKEND_URL`, `NODE_ENV`, `PORT`.

Other production secrets are stored only on the VPS / provider dashboards and
referenced by these values: TLS certs (`/etc/letsencrypt/live/kavisolutions.in/`),
Postgres/MinIO (`/opt/kavi/docker-compose.yml`), social-agent `.env`,
WhatsApp/SMTP/Postal/Mailcow credentials in their provider dashboards.

## Email platform (sending mail)

- API base: `https://api.arkasodhara.tech`
- Sender: `no-reply@kavisolutions.in` (domain `kavisolutions.in` verified in
  email-platform; DKIM/SPF/DMARC checked there)
- Customers/keys are managed in the email-platform dashboard; the plaintext
  key is shown once. Only the secret `EMAIL_PLATFORM_API_KEY` (prefix `ep_...`,
  ~59 chars) is stored in Env Manager (secret, masked).
- Full keys are `ep_` + base36 timestamp + 24 random bytes hex. The 11-char
  `ep_...` value shown in listings is only the prefix — it will return
  `401 Invalid API key` if used.

Verify delivery after changing mail config:

```bash
# trigger a career OTP (201, no devCode in production)
curl -sS -X POST https://kavisolutions.in/career-api/api/career/auth/resend-otp \
  -H 'Content-Type: application/json' -d '{"email":"<registered-email>"}'

# confirm the queued message in email-platform (use bearer: EMAIL_PLATFORM_API_KEY)
curl -sS -H "Authorization: Bearer $EP_KEY" \
  'https://api.arkasodhara.tech/v1/emails?limit=3'
# expect status "sent", tag "career-otp", from "no-reply@kavisolutions.in"
```

Rotate: create a new API key for the Kavi customer in email-platform → update
`EMAIL_PLATFORM_API_KEY` in both `be-local` and `be-production` (read-modify-
write the full env; see [`env-manager.md`](env-manager.md)) → push/deploy or
restart API → verify with the check above → revoke the old key.

## GitHub Actions (deploy) credentials

Two repos have their own deploy workflows:

| Repo | Workflow | Secrets | Variables |
| --- | --- | --- | --- |
| `kavisolutions/kavisolutions` | `.github/workflows/deploy.yml` (push `main`, dispatch) | `DEPLOY_SSH_KEY`, `DEPLOY_HOST_KEY`, `SURVEY_REPO_TOKEN` (career uses it when `CAREER_REPO_TOKEN` unset) | `DEPLOY_HOST=129.225.126.53`, `DEPLOY_USER=ubuntu` |
| `kavi-solutions/career` | `.github/workflows/deploy.yml` (push `main`, dispatch) | `DEPLOY_SSH_KEY`, `DEPLOY_HOST_KEY` | `DEPLOY_HOST=129.225.126.53`, `DEPLOY_USER=ubuntu` |

- `DEPLOY_SSH_KEY` is the private key whose public half is in
  `/home/ubuntu/.ssh/authorized_keys` on the VPS. Source key locally:
  `~/.ssh/gha_kavi` (private) / `gha_kavi.pub` (public).
- `DEPLOY_HOST_KEY` is the single known_hosts line:
  `129.225.126.53 ssh-ed25519 <VPS /etc/ssh/ssh_host_ed25519_key.pub>`.
- `SURVEY_REPO_TOKEN` / `CAREER_REPO_TOKEN` only need read access to the
  private `kavi-solutions/kavi-survey-research` and `kavi-solutions/career`
  repos. If the career token is absent the workflow tries the survey token and
  skips the career sync with a warning rather than failing the main deploy.
- `/var/www/kavi-survey` is a sibling clone updated only by the main workflow.
  Pushing `kavi-solutions/career` alone auto-deploys only the career frontend.

Rotate the SSH deploy key (repeat in both repos):

```bash
ssh-keygen -t ed25519 -N "" -C "gha-kavi-solutions-deploy" -f ~/.ssh/gha_kavi
ssh ubuntu@129.225.126.53 "echo '$(cat ~/.ssh/gha_kavi.pub)' >> ~/.ssh/authorized_keys"
gh secret set DEPLOY_SSH_KEY -R kavisolutions/kavisolutions < ~/.ssh/gha_kavi
gh secret set DEPLOY_SSH_KEY -R kavi-solutions/career < ~/.ssh/gha_kavi
# remove the old public key line from the VPS authorized_keys afterwards
```

Host key rotation: update `DEPLOY_HOST_KEY` in both repos from the VPS host key
file (`sudo cat /etc/ssh/ssh_host_ed25519_key.pub`, prefixed with the IP).

## Env Manager tokens

Read-only deploy tokens (`em_...`) are stored on disk and never in git:

```
~/.config/kavi/env-manager-be.token   # kavi-solutions-be (local; on VPS under /home/ubuntu)
~/.config/kavi/env-manager-fe.token   # kavi-solutions
```

The server copy is what `deploy/deploy.sh` uses via
`scripts/env-manager.sh pull production`. Rotate from the Env Manager project's
Tokens page, write the new token with `chmod 600`, then run
`./scripts/env-manager.sh check production`. The admin dashboard login is a
normal user password — use the dashboard UI to change it; it is not stored in
this repo.

## Adding or changing a production secret

1. Update both `be-local`/`be-production` (or the matching FE env) in Env
   Manager using a full read-modify-write (PUT replaces the whole env).
2. Add the key name to `api/.env.example` / `app/.env.example` and document it
   here if it is a new integration.
3. Pull locally: `./scripts/env-manager.sh pull local`.
4. Deploy: `deploy/deploy.sh` pulls production env on the server before build.
5. Never commit `.env*`, token files, cookies, or API keys; never paste secret
   values into PRs, screenshots, tickets or docs.
