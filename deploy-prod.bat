@echo off
echo 🚀 Starting Dropbox Clone in PRODUCTION mode...

REM Check if production environment file exists
if not exist ".env.production" (
    echo ❌ Error: .env.production file not found!
    echo Please create .env.production with your production settings.
    pause
    exit /b 1
)

REM Copy production environment
copy .env.production .env

REM Check for placeholder values
findstr /C:"your-aws-access-key-id" .env >nul
if %errorlevel%==0 (
    echo ⚠️  Warning: Please update AWS credentials in .env.production
)

findstr /C:"your-api-domain.com" .env >nul
if %errorlevel%==0 (
    echo ⚠️  Warning: Please update VITE_API_URL in .env.production
)

REM Build and start services
docker-compose down --volumes --remove-orphans
docker-compose build --no-cache
docker-compose up -d

echo ✅ Production environment started!
echo 📱 Frontend: http://localhost:3000
echo 🔧 Backend API: http://localhost:8000
echo 📚 API Docs: http://localhost:8000/docs
echo.
echo ⚠️  IMPORTANT: Update .env.production with your actual production values!
echo 📊 Check status with: docker-compose ps
echo 📋 View logs with: docker-compose logs -f
pause