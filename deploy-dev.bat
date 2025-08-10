@echo off
echo 🚀 Starting Dropbox Clone in DEVELOPMENT mode...

REM Copy development environment
copy .env.development .env

REM Build and start services
docker-compose down --volumes --remove-orphans
docker-compose build --no-cache
docker-compose up -d

echo ✅ Development environment started!
echo 📱 Frontend: http://localhost:3000
echo 🔧 Backend API: http://localhost:8000
echo 📚 API Docs: http://localhost:8000/docs
echo.
echo 📊 Check status with: docker-compose ps
echo 📋 View logs with: docker-compose logs -f
pause