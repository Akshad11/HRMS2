# ─── Stage 1: Builder ─────────────────────────────────────────────────────────
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package manifest (no lockfile needed — npm install resolves from registry)
COPY package.json ./

# Install all dependencies (dev + prod required for build)
RUN npm install

# Copy source code and Prisma schema
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Compile TypeScript → dist/
RUN npm run build

# Remove dev dependencies for the production image
RUN npm prune --production

# ─── Stage 2: Runner ──────────────────────────────────────────────────────────
FROM node:22-alpine AS runner

WORKDIR /app

# dumb-init for correct PID 1 / signal handling
RUN apk add --no-cache dumb-init

# Non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

# Copy only production runtime files
COPY --from=builder --chown=nestjs:nodejs /app/package.json ./
COPY --from=builder --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /app/dist ./dist
COPY --from=builder --chown=nestjs:nodejs /app/prisma ./prisma

# Copy entrypoint — strip Windows CRLF so #!/bin/sh works in Linux
COPY docker-entrypoint.sh ./
RUN sed -i 's/\r$//' docker-entrypoint.sh && \
    chmod +x docker-entrypoint.sh && \
    chown nestjs:nodejs docker-entrypoint.sh

# Create runtime directories and set ownership of /app to nestjs user
RUN mkdir -p /app/data /app/uploads && \
    chown -R nestjs:nodejs /app

USER nestjs

EXPOSE 5000

# Environment Variables
# App
ENV NODE_ENV=production
ENV PORT=5000
ENV API_PREFIX=api/v1
ENV CORS_ORIGINS=http://localhost:3000

# Database
ENV DATABASE_URL="postgresql://postgres:postgres@postgres:5432/hrms_db?schema=public"

# Redis
ENV REDIS_HOST=redis
ENV REDIS_PORT=6379
ENV REDIS_DB=0

# Auth
ENV JWT_SECRET="super-secret-access-key-should-be-random-string-at-least-32-chars-long"
ENV JWT_EXPIRES_IN="15m"
ENV JWT_REFRESH_SECRET="super-secret-refresh-key-should-be-random-string-at-least-32-chars-long"
ENV JWT_REFRESH_EXPIRES_IN="7d"

# Encryption (64 char hex string = 32 bytes key)
ENV ENCRYPTION_SECRET_KEY="00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff"

# Storage
ENV STORAGE_PROVIDER=local
ENV STORAGE_LOCAL_PATH=./uploads
ENV STORAGE_S3_BUCKET=my-bucket
ENV STORAGE_S3_REGION=us-east-1

# Sentry & Security
ENV SENTRY_ENABLED=false
ENV SENTRY_DSN=""
ENV HELMET_ENABLED=true
ENV CSRF_ENABLED=false
ENV COOKIE_SECRET="cookie-secret-phrase"

ENTRYPOINT ["dumb-init", "--", "./docker-entrypoint.sh"]
CMD ["node", "dist/src/main.js"]
