# Dropbox-like File Storage Application

A full-stack web application that allows users to upload, manage, and download files, similar to Dropbox. Built with FastAPI (Python) backend and React (TypeScript) frontend, fully containerized with Docker and configurable for development and production environments.

## 🚀 Quick Start

### Prerequisites
- Docker and Docker Compose installed on your system
- At least 4GB of available RAM
- Ports 3000, 8000, 5432, and 6379 available

### Environment-Based Deployment

**Development Mode (Local Storage):**
```bash
# Linux/Mac
chmod +x deploy-dev.sh
./deploy-dev.sh

# Windows
deploy-dev.bat

# Manual
cp .env.development .env
docker-compose up -d
```

**Production Mode (S3 Storage):**
```bash
# Linux/Mac
chmod +x deploy-prod.sh
./deploy-prod.sh

# Windows
deploy-prod.bat

# Manual
cp .env.production .env
# Update .env.production with your settings
docker-compose up -d
```

**Application URLs:**
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 🏗️ Architecture

### Technology Stack

**Backend:**
- **FastAPI** (Python) - Modern, fast web framework
- **PostgreSQL** - Relational database
- **SQLAlchemy** - ORM for database operations
- **JWT** - Authentication tokens
- **Redis** - Caching and session management
- **Docker** - Containerization

**Frontend:**
- **React** with **TypeScript** - UI framework
- **Tailwind CSS** - Utility-first CSS framework
- **React Context** - State management
- **Vite** - Build tool and dev server
- **Nginx** - Production web server

### Services Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   PostgreSQL    │
│   (React)       │◄──►│   (FastAPI)     │◄──►│   Database      │
│   Port: 3000    │    │   Port: 8000    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │              ┌─────────────────┐              │
         └──────────────►│     Redis       │◄─────────────┘
                        │    Cache        │
                        │   Port: 6379    │
                        └─────────────────┘
```

## 🎯 Features

### Core Functionality
- **User Authentication** - Secure registration and login with JWT tokens
- **File Upload** - Drag-and-drop interface with progress indicators
- **File Management** - List, search, filter, and organize files
- **File Preview** - View text files and images directly in the browser
- **File Download** - Secure file download with proper headers
- **File Types** - Support for txt, json, jpg, png, pdf, doc, docx files

### Advanced Features
- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Real-time Updates** - Live file upload progress and status updates
- **Search & Filter** - Find files by name, type, or upload date
- **File Statistics** - Dashboard with storage usage and file type breakdown
- **Configurable Storage** - Local filesystem for development, AWS S3 for production
- **Environment-based Configuration** - Separate dev/prod configurations
- **Security** - File type validation, size limits, and secure file handling

## 🔧 Environment Configuration

### Development Environment (.env.development)
- **Storage**: Local filesystem
- **Database**: Local PostgreSQL
- **Security**: Development keys
- **File Limits**: 50MB max file size
- **API URL**: http://localhost:8000

### Production Environment (.env.production)
- **Storage**: AWS S3 (configurable)
- **Database**: Production PostgreSQL
- **Security**: Strong production keys
- **File Limits**: 100MB max file size
- **API URL**: Production domain (configurable)

### Key Configuration Variables

| Variable | Development | Production | Description |
|----------|-------------|------------|-------------|
| `ENVIRONMENT` | development | production | Environment mode |
| `STORAGE_TYPE` | local | s3 | Storage backend |
| `DATABASE_URL` | Local PostgreSQL | Production DB | Database connection |
| `SECRET_KEY` | Dev key | Strong key | JWT signing key |
| `MAX_FILE_SIZE` | 50MB | 100MB | File size limit |
| `VITE_API_URL` | localhost:8000 | Production API | Frontend API URL |

### Customizing Production Environment

Before deploying to production, update `.env.production`:

```bash
# Required AWS S3 Configuration
AWS_ACCESS_KEY_ID=your-actual-access-key-id
AWS_SECRET_ACCESS_KEY=your-actual-secret-access-key
AWS_BUCKET_NAME=your-production-bucket-name
AWS_REGION=your-preferred-region

# Required Frontend Configuration
VITE_API_URL=https://your-api-domain.com

# Required Security Configuration
SECRET_KEY=your-super-secure-production-key
POSTGRES_PASSWORD=your-secure-database-password
```

## 🐳 Docker Services

### Service Details

| Service | Container | Port | Description |
|---------|-----------|------|-------------|
| Frontend | `dropbox_frontend` | 3000 | React app served by Nginx |
| Backend | `dropbox_backend` | 8000 | FastAPI application |
| Database | `dropbox_postgres` | 5432 | PostgreSQL database |
| Cache | `dropbox_redis` | 6379 | Redis cache |

### Docker Commands

```bash
# Development deployment
./deploy-dev.sh  # or deploy-dev.bat on Windows

# Production deployment
./deploy-prod.sh  # or deploy-prod.bat on Windows

# Manual commands
docker-compose up -d          # Start all services
docker-compose logs -f        # View logs
docker-compose ps            # Check status
docker-compose down          # Stop services
docker-compose down -v       # Stop and remove data
```

## 📁 Project Structure

```
dropbox-clone/
├── .env.development         # Development configuration
├── .env.production          # Production configuration
├── deploy-dev.sh/.bat       # Development deployment scripts
├── deploy-prod.sh/.bat      # Production deployment scripts
├── docker-compose.yml       # Service orchestration
├── backend/                 # FastAPI backend
│   ├── app/
│   │   ├── api/            # API endpoints
│   │   ├── models/         # Database models
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── services/       # Business logic
│   │   └── utils/          # Utilities
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   └── types/          # TypeScript types
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
└── README.md
```

## 🔒 Security Features

- **JWT Authentication** with secure token handling
- **Password Hashing** using bcrypt
- **File Type Validation** to prevent malicious uploads
- **File Size Limits** to prevent abuse
- **Path Traversal Protection** for secure file handling
- **CORS Configuration** for secure cross-origin requests
- **Security Headers** in Nginx configuration
- **Environment-based Security** - Different keys for dev/prod

## 🚀 API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user
- `POST /auth/refresh` - Refresh token

### Files
- `POST /files/upload` - Upload single file
- `POST /files/upload-multiple` - Upload multiple files
- `GET /files` - List files with pagination and filtering
- `GET /files/{id}` - Get file metadata
- `GET /files/{id}/download` - Download file
- `GET /files/{id}/preview` - Preview file content
- `DELETE /files/{id}` - Delete file
- `GET /files/stats` - Get file statistics

## 🔍 Health Checks

All services include health checks:

```bash
# Check all services status
docker-compose ps

# Check individual service health
curl http://localhost:3000/     # Frontend
curl http://localhost:8000/health  # Backend
```

## 🛠️ Development

### Local Development (without Docker)

If you prefer to run services locally for development:

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Database (still use Docker)
docker-compose up -d postgres redis
```

### Database Management

```bash
# Access PostgreSQL
docker-compose exec postgres psql -U dropbox_user -d dropbox_db

# View database logs
docker-compose logs postgres

# Reset database
docker-compose down -v
docker-compose up -d
```

## 📊 Monitoring

### Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Resource Usage
```bash
# View resource usage
docker stats

# View disk usage
docker system df
```

## 🚨 Troubleshooting

### Common Issues

**Frontend build fails with npm ci:**
- **Fixed**: Updated Dockerfile to install all dependencies including devDependencies

**Port conflicts:**
```bash
# Check what's using the ports
netstat -tulpn | grep :3000
netstat -tulpn | grep :8000
```

**Environment issues:**
```bash
# Verify environment file
cat .env

# Check if correct environment is loaded
docker-compose config
```

**Database connection issues:**
```bash
# Reset database
docker-compose down -v
docker-compose up -d
```

**Build failures:**
```bash
# Clean rebuild
docker-compose down --volumes --remove-orphans
docker-compose build --no-cache
docker-compose up -d
```

### Getting Help

- Check the logs: `docker-compose logs -f`
- Verify services: `docker-compose ps`
- Check environment: `docker-compose config`
- API documentation: http://localhost:8000/docs

## 🎯 Production Checklist

Before deploying to production:

- [ ] Update `.env.production` with real values
- [ ] Set strong `SECRET_KEY`
- [ ] Configure AWS S3 credentials
- [ ] Update `VITE_API_URL` to production domain
- [ ] Set secure database passwords
- [ ] Configure proper CORS origins
- [ ] Set up SSL/TLS certificates
- [ ] Configure backup strategy
- [ ] Set up monitoring and logging

## 📝 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test with deployment scripts
5. Submit a pull request

## 🎯 Roadmap

- [ ] File sharing with public links
- [ ] File versioning
- [ ] Bulk operations
- [ ] Advanced search
- [ ] File synchronization
- [ ] Mobile app
- [ ] Automated testing suite

---

**Ready to get started?**

**Development:** Run `./deploy-dev.sh` (or `deploy-dev.bat` on Windows)  
**Production:** Update `.env.production` then run `./deploy-prod.sh` (or `deploy-prod.bat` on Windows)

Visit http://localhost:3000 to access the application!