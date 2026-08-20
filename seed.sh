#!/bin/bash

set -e

echo "================================="
echo "Starting Prisma Database Seeder"
echo "================================="

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Check if Docker container hrms_backend is currently running
if command -v docker >/dev/null 2>&1 && docker ps --format '{{.Names}}' | grep -q "^hrms_backend$"; then
  echo "Detected running Docker container 'hrms_backend'."
  echo "Executing Prisma db seed inside container..."
  docker exec -t hrms_backend npx prisma db seed
else
  echo "No running container 'hrms_backend' detected."
  echo "Executing local Prisma db seed in backend directory..."
  cd "$SCRIPT_DIR/backend"
  npx prisma db seed
fi

echo "================================="
echo "Database seeding finished successfully!"
echo "================================="
