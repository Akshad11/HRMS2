#!/bin/sh
set -e

echo "Running Prisma migrations..."
npx prisma migrate deploy || true

echo "Starting NestJS application..."
exec "$@"
