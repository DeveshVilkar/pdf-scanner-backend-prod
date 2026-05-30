#!/bin/bash
set -e

echo "🚀 Starting backend deployment..."

cd backend

echo "📦 Installing dependencies..."
npm install --production

echo "🔧 Setting up environment..."
if [ ! -f .env ]; then
  echo "⚠️  .env file not found. Please create it first."
  exit 1
fi

echo "🏃 Starting application with PM2..."
pm2 delete pdf-scanner-api || true
pm2 start src/server.js --name "pdf-scanner-api" --env production
pm2 save

echo "✅ Backend deployment complete!"
pm2 status
