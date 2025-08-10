#!/bin/bash

# Production Deployment Script
echo "🚀 Starting Dropbox Clone in PRODUCTION mode..."

# Check if production environment file exists
if [ ! -f ".env.production" ]; then
    echo "❌ Error: .env.production file not found!"
    echo "Please create .env.production with your production settings."
    exit 1
fi

# Copy production environment
cp .env.production .env

# Validate required production variables
if grep -q "your-aws-access-key-id" .env; then
    echo "⚠️  Warning: Please update AWS credentials in .env.production"
fi

if grep -q "your-api-domain.com" .env; then
    echo "⚠️  Warning: Please update VITE_API_URL in .env.production"
fi

# Build and start services
docker-compose down --volumes --remove-orphans
docker-compose build --no-cache
docker-compose up -d

echo "✅ Production environment started!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:8000"
echo "📚 API Docs: http://localhost:8000/docs"
echo ""
echo "⚠️  IMPORTANT: Update .env.production with your actual production values!"
echo "📊 Check status with: docker-compose ps"
echo "📋 View logs with: docker-compose logs -f"