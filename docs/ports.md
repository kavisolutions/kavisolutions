# Port map

Local development owns one reserved block: **2600–2699**. Do not give these
ports to another project on the same machine. Production uses different ports
and is set by PM2, nginx and the server compose file — never by this block.

## Local (bare-metal and Docker)

| Service | Port | Override |
| --- | --- | --- |
| Main web (Next.js) | `2600` | `WEB_PORT`, `next dev -p 2600` |
| Main API (NestJS) | `2601` | `API_PORT`, `PORT` |
| Survey API (same NestJS code) | `2602` | `SURVEY_API_PORT`, `PORT` |
| Survey frontend (Next.js) | `2603` | `SURVEY_PORT`, `next dev -p 2603` |
| PostgreSQL (root compose) | `2604` | `POSTGRES_PORT` |
| MinIO S3 API | `2605` | `MINIO_PORT` |
| MinIO console | `2606` | `MINIO_CONSOLE_PORT` |
| Social agent (optional) | `2607` | `SOCIAL_PORT`, `PORT` |
| Career frontend (Next.js) | `2608` | `CAREER_PORT`, `next dev -p 2608` |

Reserved but unused: `2609–2610`.

## Auxiliary local stacks

| Stack | Service | Port |
| --- | --- | --- |
| `api/docker-compose.yml` | PostgreSQL | `2611` |
| `api/docker-compose.yml` | MinIO S3 API | `2612` |
| `api/docker-compose.yml` | MinIO console | `2613` |
| `survey/docker-compose.yml` (standalone) | Survey frontend | `2614` |
| `career/docker-compose.yml` (standalone) | Career frontend | `2615` |

Reserved: `2616–2699`.

## Production (unchanged)

| Service | Port |
| --- | --- |
| Main web | `3111` |
| Main API | `3200` |
| Survey API | `3201` |
| Survey frontend | `3004` |
| Career frontend | `3005` |
| Social agent | `3300` (localhost only) |
| PostgreSQL | `5436` (127.0.0.1) |
| MinIO | `9002` / `9003` (127.0.0.1) |

Production containers still listen on their internal ports (`3200`, `3004`,
`3300`, `3000`); only the published host ports differ locally.

## Rules

1. Add a new local service inside `2600–2699`, not in the production range.
2. Keep container-internal ports unchanged; change only the host side of the
   `ports:` mapping.
3. Update this file, `docker-compose.yml`, `.env.example` files and
   `docs/docker-local.md` together.
