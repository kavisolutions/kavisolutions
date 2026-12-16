# Security practices — Kavi Solutions and related projects

Task #236: keep a living record of the security practices actually followed
while building Kavi Solutions and the related Kavi apps (main web/API, Survey,
Career, project trackers and internal tools). Update this file whenever a
control changes.

This is an engineering reference, not a compliance certificate.

## 1. Authentication and authorisation

| Practice | Where it lives |
| --- | --- |
| Auth is handled by Better Auth on the backend; the web app proxies `/api/*` so the session cookie stays first-party | `api/src/auth/auth.config.ts`, `app/next.config.ts` |
| Email/password sign-up is disabled for the main app; accounts are provisioned by admins | `api/src/auth/auth.config.ts` |
| Google OAuth is optional and only enabled when both client id and secret are configured; account linking trusts Google's verified email | `api/src/auth/auth.config.ts` |
| Passwords use scrypt for new accounts; legacy bcrypt hashes verify but are not used for new passwords | `api/src/auth/auth.config.ts` |
| Global auth guard protects every route unless explicitly marked `@Public()`, `@OptionalAuth()` or `@AdminOnly()` | `api/src/auth/auth.guard.ts`, `api/src/_shared/route-auth.ts` |
| Admin access requires an allowlisted admin email or admin role; permission checks are enforced server-side with `@RequirePermission` | `api/src/_shared/admin-check.ts`, `api/src/modules/access/` |
| Career roles (`candidate`, `admin`, `interviewer`, `hr`) are checked on the server, not only in the UI | `api/src/modules/career/career.constants.ts` |
| One-time codes and password-reset tokens are short-lived, single-use and stored as hashes (Career OTPs use SHA-256) | `api/src/modules/career/career-auth.service.ts` |

## 2. API hardening

- **Helmet** security headers are enabled globally (`api/src/main.ts`).
- **CORS** is restricted to configured origins with credentials allowed only
  for those origins (`CORS_ALLOWED_ORIGINS`).
- **Validation** uses a global `ValidationPipe` with `whitelist: true` and
  `transform: true`, so unknown fields are stripped and DTO classes are
  validated.
- **Request size limits** are small by default (`1mb` JSON / `2mb` urlencoded);
  the larger social-upload parser is only mounted on the authenticated admin
  social path.
- **Rate limiting** uses `@nestjs/throttler` globally and tighter per-route
  limits (`@Throttle`) on public forms, auth-sensitive and enquiry endpoints.
- **Trusted proxy handling**: throttler tracker only trusts `X-Real-IP` from a
  loopback peer (nginx), never client-controlled `X-Forwarded-For` prefixes.
- **Input sanitisation** uses shared `sanitizeText` limits and HTML escaping in
  emails; CSV exports neutralise spreadsheet-formula prefixes.
- **Database access** goes through Drizzle parameterised queries; no string
  concatenation of user input into SQL.
- Errors returned to public forms do not include submitted personal data or
  stack traces; logs record transport failures only.

## 3. Uploads and files

- Uploads are authenticated (`CurrentUser` required).
- File type is detected from magic bytes, not the client MIME type or filename
  (`api/src/_shared/file-sniff.ts`); only jpg/png/webp/gif images are accepted
  for public uploads (PDF sniffing is available for certificate flows).
- Extension is derived from the detected type and size is capped (5 MB for
  public images).
- Object keys are server-generated (`<userId>/<timestamp>.<ext>`), never the
  original filename.
- Public avatars live in the public-read bucket; certificate PDFs live in a
  separate **private** bucket and are streamed through the API with explicit
  cache headers. Certificate IDs are not enumerable through a public bucket.
- MinIO default credentials are rejected in production by the env schema.
- Mounted Docker/Postgres/MinIO ports are bound to localhost in production
  deployment configs; secrets stay in `.env` files that are gitignored.

## 4. Frontend and content security

- Admin pages are client-side screens backed by server-enforced APIs; hiding a
  button is never treated as authorisation.
- Token links (fellowship offer/interview, mentor portal, alumni self-update,
  certificate verification) are opaque tokens and scoped to one action.
- Public service pages are hidden (404) unless explicitly published; the page
  visibility check fails closed when the API is unavailable.
- External links opened from public pages use `target="_blank"` with
  `rel="noopener noreferrer"` where applicable.
- Markdown/rich text from users is rendered through the shared formatter with
  safe defaults; no arbitrary HTML injection.
- No secrets are exposed through `NEXT_PUBLIC_*` variables; only API base URLs
  and public keys are public.

## 5. Data minimisation and privacy

- Public forms ask only for contact and scoping details; forms warn users not
  to send citizen data, credentials or confidential documents.
- Lead capture is best-effort and separate from mail delivery; personal data is
  not logged on failures.
- Survey and leadership data rules (consent, back-checks, no fabricated data)
  are documented in `docs/survey-templates.md` and the survey roadmap.
- Alumni/fellowship records are internal; self-service links are token-scoped.
- Role-based access limits sensitive modules (leads, programme operations,
  access roles, admins) to appropriate roles.

## 6. Delivery and operations

- Deployment uses nginx TLS termination, PM2 process supervision and
  containerised Postgres/MinIO; local-only services are not exposed publicly.
- Secrets are pulled/managed through the Env Manager or server `.env` files;
  `.env` is never committed. Rotate SMTP, OAuth, S3 and bot tokens on staff
  changes.
- Database migrations are reviewed and applied through the migration runner;
  seed DML is idempotent and never overwrites editor-published content.
- Backups and retention: keep database dumps encrypted, test restores, and
  apply the surveyor retention purge (`npm run surveyors:purge`).
- Dependency hygiene: run `npm audit` / updates on a schedule and pin major
  versions.

## 7. Known follow-ups

- [ ] Add automated dependency/security scanning in CI.
- [ ] Add a documented incident-response contact and breach notification
      checklist.
- [ ] Review session lifetimes and enforce 2FA for admin accounts where
      available.
- [ ] Add backup restore drills with recorded evidence.
- [ ] Add Content-Security-Policy reporting before tightening to enforce mode.
- [ ] Re-check third-party OAuth scopes and webhook secrets per integration.
