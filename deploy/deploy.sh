#!/usr/bin/env bash
#
# Deploy Kavi Solutions (Next.js site + NestJS API) on the app server.
#
# Runs ON the server inside the cloned repository. The repo root holds two apps:
# the Next.js frontend in ./app and the NestJS backend in ./api.
#
# Usage:
#   ./deploy/deploy.sh              # pull latest main, install/build/reload both apps
#   ./deploy/deploy.sh --no-pull    # deploy what is already on disk (used by CI)
#
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API_DIR="${APP_DIR}/api"
FE_DIR="${APP_DIR}/app"
SURVEY_DIR="${SURVEY_DIR:-${APP_DIR}/../kavi-survey}"
# Survey is its own repository (kavi-solutions/kavi-survey-research), cloned as
# a sibling of this checkout: /var/www/kavi-survey next to /var/www/kavi-solutions.
# The CI workflow keeps that clone in sync before running this script.
CAREER_DIR="${CAREER_DIR:-${APP_DIR}/../kavi-career}"
# Career is likewise a separate repository (kavi-solutions/career), cloned as
# /var/www/kavi-career. It has no API process of its own: the browser calls the
# main kavi-solutions API through nginx (/career-api -> :3200).
KAVI_UI_DIR="${KAVI_UI_DIR:-${APP_DIR}/../kavi-ui}"
# Shared component library (@kavi/ui) consumed by career as ../kavi-ui.
# Fixed ports: PM2 ecosystem configs and deploy/nginx.conf hardcode these too.
# Do not allow shell overrides here — the build would bake a BACKEND_URL for a
# port nothing listens on and the health checks would poll the wrong ports.
FE_PORT=3111
BE_PORT=3200
SURVEY_PORT=3004
SURVEY_BE_PORT=3201
PUBLIC_URL="${PUBLIC_URL:-https://kavisolutions.in}"
FE_APP="kavi-solutions"
BE_APP="kavi-solutions-be"
SURVEY_APP="kavi-survey"
SURVEY_BE_APP="kavi-solutions-survey-be"
CAREER_APP="kavi-career"
CAREER_PORT=3005
SOCIAL_APP="kavi-social-agent"
SOCIAL_PORT=3300
BRANCH="${BRANCH:-main}"
PULL=1
[ "${1:-}" = "--no-pull" ] && PULL=0

# Snapshot the current build output once, before any build overwrites it. If a
# later step fails after processes have been switched, we restore these bytes
# and restart PM2 instead of leaving a half-deployed site online.
#
# Survey runs from .next/standalone, so backing up the whole survey/.next
# duplicates the standalone output plus build cache. That copy is large enough
# to exhaust /tmp quotas on a full VPS. Back up only the runtime directory.
# Survey lives outside APP_DIR (separate repo), so it is snapshot separately.
BUILD_DIRS=(api/dist app/.next)
SURVEY_BUILD_REL=".next/standalone"
CAREER_BUILD_REL=".next/standalone"
BACKUP_ROOT="${TMPDIR:-/tmp}"
# Old failed deploys left multi-GB kavi-deploy-backup.* directories behind.
# Deploys are serialized by the GitHub concurrency group, so anything matching
# this prefix before we start is stale.
find "${BACKUP_ROOT}" -maxdepth 1 -type d -name 'kavi-deploy-backup.*' -exec rm -rf {} + 2>/dev/null || true
BACKUP_DIR="$(mktemp -d "${BACKUP_ROOT}/kavi-deploy-backup.XXXXXX")"
SWITCHED=0

cleanup_backup() {
  rm -rf "${BACKUP_DIR}" 2>/dev/null || true
}

snapshot_builds() {
  local rel src
  for rel in "${BUILD_DIRS[@]}"; do
    src="${APP_DIR}/${rel}"
    if [ -e "${src}" ]; then
      mkdir -p "${BACKUP_DIR}/$(dirname "${rel}")"
      cp -a "${src}" "${BACKUP_DIR}/${rel}"
    fi
  done
  if [ -e "${SURVEY_DIR}/${SURVEY_BUILD_REL}" ]; then
    mkdir -p "${BACKUP_DIR}/survey"
    cp -a "${SURVEY_DIR}/${SURVEY_BUILD_REL}" "${BACKUP_DIR}/survey/standalone"
  fi
  if [ -e "${CAREER_DIR}/${CAREER_BUILD_REL}" ]; then
    mkdir -p "${BACKUP_DIR}/career"
    cp -a "${CAREER_DIR}/${CAREER_BUILD_REL}" "${BACKUP_DIR}/career/standalone"
  fi
}

restore_builds() {
  local rel dest
  for rel in "${BUILD_DIRS[@]}"; do
    if [ -e "${BACKUP_DIR}/${rel}" ]; then
      dest="${APP_DIR}/${rel}"
      rm -rf "${dest}"
      mkdir -p "$(dirname "${dest}")"
      cp -a "${BACKUP_DIR}/${rel}" "${dest}"
    fi
  done
  if [ -e "${BACKUP_DIR}/survey/standalone" ]; then
    dest="${SURVEY_DIR}/${SURVEY_BUILD_REL}"
    rm -rf "${dest}"
    mkdir -p "$(dirname "${dest}")"
    cp -a "${BACKUP_DIR}/survey/standalone" "${dest}"
  fi
  if [ -e "${BACKUP_DIR}/career/standalone" ]; then
    dest="${CAREER_DIR}/${CAREER_BUILD_REL}"
    rm -rf "${dest}"
    mkdir -p "$(dirname "${dest}")"
    cp -a "${BACKUP_DIR}/career/standalone" "${dest}"
  fi
}

rollback() {
  [ "${SWITCHED}" = "1" ] || return 0
  echo "==> Deployment failed after process restart; rolling back previous build"
  restore_builds || true
  pm2 delete "${FE_APP}" "${BE_APP}" "${SURVEY_APP}" "${SURVEY_BE_APP}" "${CAREER_APP}" >/dev/null 2>&1 || true
  (cd "${API_DIR}" && PORT="${BE_PORT}" pm2 start ecosystem.config.js --update-env) || true
  (cd "${FE_DIR}" && PORT="${FE_PORT}" pm2 start ecosystem.config.js --update-env) || true
  (cd "${SURVEY_DIR}" && PORT="${SURVEY_PORT}" pm2 start ecosystem.config.js --update-env) || true
  if [ -f "${CAREER_DIR}/ecosystem.config.js" ]; then
    (cd "${CAREER_DIR}" && PORT="${CAREER_PORT}" pm2 start ecosystem.config.js --update-env) || true
  fi
  pm2 save || true
  SWITCHED=0
}
trap rollback EXIT

cd "${APP_DIR}"
snapshot_builds

if [ "${PULL}" = "1" ]; then
  echo "==> Pulling latest ${BRANCH}"
  git pull --ff-only origin "${BRANCH}"

  # Survey is a separate private repo. Best effort: CI passes --no-pull and
  # syncs it itself; a manual run without credentials keeps the current clone.
  if [ -d "${SURVEY_DIR}/.git" ]; then
    echo "==> Pulling latest survey"
    GIT_TERMINAL_PROMPT=0 git -C "${SURVEY_DIR}" pull --ff-only origin "${BRANCH}" \
      || echo "WARN: survey pull failed; building the existing survey checkout"
  fi

  if [ -d "${CAREER_DIR}/.git" ]; then
    echo "==> Pulling latest career"
    GIT_TERMINAL_PROMPT=0 git -C "${CAREER_DIR}" pull --ff-only origin "${BRANCH}" \
      || echo "WARN: career pull failed; building the existing career checkout"
  fi
fi

# Runtime env comes from Env Manager. The read-only deploy tokens live outside
# the repository in ~/.config/kavi (0600). Set ENV_PULL=0 only for an emergency
# deploy that must use the existing .env files. The pull verifies TLS; if this
# host's CA cannot validate env.arkasodhara.tech, install the CA (or use
# ENV_PULL=0). ENV_MANAGER_INSECURE=1 is an emergency-only fallback.
ENV_PULL="${ENV_PULL:-1}"
if [ "${ENV_PULL}" = "1" ]; then
  echo "==> Pulling runtime env from Env Manager"
  "${APP_DIR}/scripts/env-manager.sh" pull production
else
  echo "==> Env Manager pull skipped (ENV_PULL=0)"
fi

# The social-agent sidecar is not stored in Env Manager yet, so the API bridge
# must be synced from the sidecar's local .env after the pull. Otherwise the
# next deploy would drop SOCIAL_AGENT_URL/ADMIN_TOKEN from api/.env.
SOCIAL_ENV_FILE="${APP_DIR}/social-agent/.env"
if [ -f "${SOCIAL_ENV_FILE}" ]; then
  SOCIAL_ADMIN_TOKEN="$(sed -n 's/^ADMIN_TOKEN=//p' "${SOCIAL_ENV_FILE}" | head -n1)"
  if [ -n "${SOCIAL_ADMIN_TOKEN}" ]; then
    SOCIAL_ENV_TMP="$(mktemp)"
    grep -v -E '^SOCIAL_AGENT_(URL|ADMIN_TOKEN)=' "${API_DIR}/.env" > "${SOCIAL_ENV_TMP}" || true
    printf 'SOCIAL_AGENT_URL=http://127.0.0.1:%s\nSOCIAL_AGENT_ADMIN_TOKEN=%s\n' \
      "${SOCIAL_PORT}" "${SOCIAL_ADMIN_TOKEN}" >> "${SOCIAL_ENV_TMP}"
    install -m 600 "${SOCIAL_ENV_TMP}" "${API_DIR}/.env"
    rm -f "${SOCIAL_ENV_TMP}"
    echo "==> [social] Synced API bridge from social-agent/.env"
  fi
fi

if ! command -v pm2 >/dev/null 2>&1; then
  echo "==> Installing PM2"
  npm install -g pm2
fi

# ---------------------------------------------------------------- backend ----
echo "==> [api] Installing dependencies"
cd "${API_DIR}"
npm ci || npm install

echo "==> [api] Building"
npm run build

# Migrate only after the new build exists: a failed build must not leave the
# database ahead of the running code.
echo "==> [api] Applying DB migrations"
npm run db:migrate

# PM2 keeps the previous `script`/`cwd` on startOrReload, so delete the apps
# first to make sure a moved entrypoint is picked up. The ecosystem file starts
# the main API (:3200) and the survey API (:3201) from the same build.
echo "==> [api] Reloading ${BE_APP} on port ${BE_PORT} and ${SURVEY_BE_APP} on port ${SURVEY_BE_PORT}"
SWITCHED=1
pm2 delete "${BE_APP}" "${SURVEY_BE_APP}" >/dev/null 2>&1 || true
PORT="${BE_PORT}" pm2 start ecosystem.config.js --update-env
pm2 save

# --------------------------------------------------------------- frontend ----
echo "==> [web] Installing dependencies"
cd "${FE_DIR}"
npm ci || npm install

echo "==> [web] Building production bundle"
# Rewrites in next.config.ts are baked in at build time; the API origin must be
# present here as well as in the running PM2 process.
export BACKEND_URL="${BACKEND_URL:-http://127.0.0.1:${BE_PORT}}"
npm run build

echo "==> [web] Reloading ${FE_APP} on port ${FE_PORT}"
pm2 delete "${FE_APP}" >/dev/null 2>&1 || true
PORT="${FE_PORT}" pm2 start ecosystem.config.js --update-env
pm2 save

# ------------------------------------------------------------- survey ----
# Separate frontend, own API process (same codebase/database). Browser calls
# use the same-origin /survey-api path handled by nginx.
if [ ! -f "${SURVEY_DIR}/package.json" ]; then
  echo "ERROR: survey frontend is missing at ${SURVEY_DIR}."
  echo "       Clone it: git clone https://github.com/kavi-solutions/kavi-survey-research ${SURVEY_DIR}"
  exit 1
fi

echo "==> [survey] Installing dependencies"
cd "${SURVEY_DIR}"
npm ci || npm install

echo "==> [survey] Building production bundle"
export API_BASE_URL="${SURVEY_API_URL:-http://127.0.0.1:${SURVEY_BE_PORT}}"
export NEXT_PUBLIC_API_BASE_URL="${SURVEY_PUBLIC_API_PATH:-/survey-api}"
export NEXT_PUBLIC_APP_URL="${SURVEY_PUBLIC_URL:-${PUBLIC_URL}}"
export AUTH_PUBLIC_URL="${SURVEY_PUBLIC_URL:-${PUBLIC_URL}}"
npm run build

# `output: "standalone"` does not copy these into the standalone directory.
rm -rf .next/standalone/.next/static .next/standalone/public
cp -a .next/static .next/standalone/.next/static
if [ -d public ]; then cp -a public .next/standalone/public; fi

echo "==> [survey] Reloading ${SURVEY_APP} on port ${SURVEY_PORT}"
pm2 delete "${SURVEY_APP}" >/dev/null 2>&1 || true
PORT="${SURVEY_PORT}" pm2 start ecosystem.config.js --update-env
pm2 save

# ------------------------------------------------------------- career ----
# Separate frontend served at /career. It has no API process: browser calls go
# to the main API through nginx at /career-api. Skip cleanly when the sibling
# clone is absent so a missing optional app never blocks the main deploy.
CAREER_READY=0
if [ -f "${CAREER_DIR}/package.json" ]; then
  if [ -f "${KAVI_UI_DIR}/package.json" ]; then
    echo "==> [kavi-ui] Installing dependencies"
    (cd "${KAVI_UI_DIR}" && npm ci --no-audit --no-fund || npm install --no-audit --no-fund)
  else
    echo "ERROR: shared @kavi/ui library is missing at ${KAVI_UI_DIR}"
    exit 1
  fi
  echo "==> [career] Installing dependencies"
  cd "${CAREER_DIR}"
  npm ci || npm install

  echo "==> [career] Building production bundle"
  export NEXT_PUBLIC_API_BASE_URL="${CAREER_PUBLIC_API_PATH:-/career-api}"
  npm run build

  # `output: "standalone"` does not copy these into the standalone directory.
  # Monorepo root (parent kavi dir) nests it: .next/standalone/<checkout>/.
  STANDALONE_SERVER="$(find .next/standalone -maxdepth 2 -name server.js -print -quit)"
  if [ -z "${STANDALONE_SERVER}" ]; then
    echo "ERROR: career standalone server.js was not produced"
    exit 1
  fi
  STANDALONE_ROOT="$(dirname "${STANDALONE_SERVER}")"
  rm -rf "${STANDALONE_ROOT}/.next/static" "${STANDALONE_ROOT}/public"
  cp -a .next/static "${STANDALONE_ROOT}/.next/static"
  if [ -d public ]; then cp -a public "${STANDALONE_ROOT}/public"; fi

  echo "==> [career] Reloading ${CAREER_APP} on port ${CAREER_PORT}"
  pm2 delete "${CAREER_APP}" >/dev/null 2>&1 || true
  PORT="${CAREER_PORT}" pm2 start ecosystem.config.js --update-env
  pm2 save
  CAREER_READY=1
else
  echo "==> [career] Skipped (${CAREER_DIR} is not cloned)"
fi

# ---------------------------------------------------------- social agent ----
# Optional sidecar: image calendar + scheduled captions + publishing.
# Its runtime config lives in social-agent/.env, which is untracked and
# preserved across deploys. If the directory is absent, skip it.
SOCIAL_DIR="${APP_DIR}/social-agent"
SOCIAL_READY=0
if [ -f "${SOCIAL_DIR}/package.json" ] && [ -f "${SOCIAL_DIR}/.env" ]; then
  echo "==> [social] Installing dependencies"
  cd "${SOCIAL_DIR}"
  npm ci || npm install

  echo "==> [social] Building"
  # A stale dist from an earlier deploy can otherwise survive a tsc run that
  # decides nothing changed, leaving old routes in production.
  rm -rf dist
  npm run build

  echo "==> [social] Reloading ${SOCIAL_APP} on port ${SOCIAL_PORT}"
  pm2 delete "${SOCIAL_APP}" >/dev/null 2>&1 || true
  PORT="${SOCIAL_PORT}" pm2 start ecosystem.config.cjs --update-env
  pm2 save
  SOCIAL_READY=1
else
  echo "==> [social] Skipped (social-agent/.env is not configured)"
fi

# -------------------------------------------------------------- health ------
wait_for_static_asset() {
  local app="$1" port="$2" route="$3" html asset
  html="$(curl -fsS "http://127.0.0.1:${port}${route}" 2>/dev/null || true)"
  asset="$(printf '%s' "${html}" | grep -o "${route}/_next/static/[^\"]*\.css" | head -n1 || true)"
  if [ -z "${asset}" ]; then
    echo "ERROR: ${app} HTML did not reference a stylesheet on port ${port}. Check: pm2 logs ${app}"
    exit 1
  fi
  for attempt in $(seq 1 15); do
    if curl -fsS -o /dev/null "http://127.0.0.1:${port}${asset}" 2>/dev/null; then
      echo "    ${app} static assets OK"
      return 0
    fi
    if [ "${attempt}" = "15" ]; then
      echo "ERROR: ${app} static asset ${asset} failed on port ${port}. Check: pm2 logs ${app}"
      exit 1
    fi
    sleep 2
  done
}

echo "==> Health checks"
for attempt in $(seq 1 15); do
  if curl -fsS -o /dev/null "http://127.0.0.1:${BE_PORT}/api/health" 2>/dev/null; then
    echo "    api OK (:${BE_PORT})"
    break
  fi
  if [ "${attempt}" = "15" ]; then
    echo "ERROR: API did not respond on port ${BE_PORT}. Check: pm2 logs ${BE_APP}"
    exit 1
  fi
  sleep 2
done

for attempt in $(seq 1 15); do
  if curl -fsS -o /dev/null "http://127.0.0.1:${SURVEY_BE_PORT}/api/health" 2>/dev/null; then
    echo "    survey api OK (:${SURVEY_BE_PORT})"
    break
  fi
  if [ "${attempt}" = "15" ]; then
    echo "ERROR: survey API did not respond on port ${SURVEY_BE_PORT}. Check: pm2 logs ${SURVEY_BE_APP}"
    exit 1
  fi
  sleep 2
done

for attempt in $(seq 1 15); do
  if curl -fsS -o /dev/null "http://127.0.0.1:${FE_PORT}/" 2>/dev/null; then
    echo "    web OK (:${FE_PORT})"
    break
  fi
  if [ "${attempt}" = "15" ]; then
    echo "ERROR: web app did not respond on port ${FE_PORT}. Check: pm2 logs ${FE_APP}"
    exit 1
  fi
  sleep 2
done

for attempt in $(seq 1 15); do
  if curl -fsS -o /dev/null "http://127.0.0.1:${SURVEY_PORT}/survey" 2>/dev/null; then
    echo "    survey frontend OK (:${SURVEY_PORT})"
    break
  fi
  if [ "${attempt}" = "15" ]; then
    echo "ERROR: survey frontend did not respond on port ${SURVEY_PORT}. Check: pm2 logs ${SURVEY_APP}"
    exit 1
  fi
  sleep 2
done
wait_for_static_asset "${SURVEY_APP}" "${SURVEY_PORT}" "/survey"

if [ "${CAREER_READY}" = "1" ]; then
  for attempt in $(seq 1 15); do
    if curl -fsS -o /dev/null "http://127.0.0.1:${CAREER_PORT}/career" 2>/dev/null; then
      echo "    career frontend OK (:${CAREER_PORT})"
      break
    fi
    if [ "${attempt}" = "15" ]; then
      echo "ERROR: career frontend did not respond on port ${CAREER_PORT}. Check: pm2 logs ${CAREER_APP}"
      exit 1
    fi
    sleep 2
  done
  wait_for_static_asset "${CAREER_APP}" "${CAREER_PORT}" "/career"
fi

if [ "${SOCIAL_READY}" = "1" ]; then
  for attempt in $(seq 1 15); do
    if curl -fsS -o /dev/null "http://127.0.0.1:${SOCIAL_PORT}/health" 2>/dev/null; then
      echo "    social agent OK (:${SOCIAL_PORT})"
      break
    fi
    if [ "${attempt}" = "15" ]; then
      echo "ERROR: social agent did not respond on port ${SOCIAL_PORT}. Check: pm2 logs ${SOCIAL_APP}"
      exit 1
    fi
    sleep 2
  done
fi

# All health checks passed: keep the new build, disable the rollback trap.
SWITCHED=0
rm -rf "${BACKUP_DIR}"
echo "==> Done."
