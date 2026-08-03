#!/bin/bash

set -e

echo "================================="
echo "Starting deployment..."
echo "================================="

echo "Pulling latest code..."
git pull origin main

echo "Building and restarting containers..."
docker compose --env-file ./frontend/.env up -d --build

echo "Removing unused images..."
docker image prune -f

echo "================================="
echo "Deployment completed successfully!"
echo "================================="

docker compose ps