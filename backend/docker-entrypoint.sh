#!/bin/sh
set -e

echo "Pushing Prisma schema to database..."
npx prisma db push --accept-data-loss

echo "Seeding initial database data..."
npx ts-node prisma/seed.ts || true

echo "Starting NestJS application..."
exec "$@"
