# Kavi Solutions — Next.js production image
#
# The API origin is baked into the Next.js rewrites at build time, so
# BACKEND_URL must point at the API service on the Docker network.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG BACKEND_URL=http://api:3200
ARG SURVEY_SERVICE_URL=http://survey:3004
ARG MINIO_PUBLIC_URL=http://minio:9000
ENV BACKEND_URL=${BACKEND_URL}
ENV SURVEY_SERVICE_URL=${SURVEY_SERVICE_URL}
ENV MINIO_PUBLIC_URL=${MINIO_PUBLIC_URL}
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup -S nodejs && adduser -S nextjs -G nodejs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1

CMD ["node", "server.js"]
