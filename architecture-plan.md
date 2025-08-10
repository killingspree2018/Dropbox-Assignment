# Dropbox-like Application Architecture Plan

## Technology Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: PostgreSQL
- **ORM**: SQLAlchemy
- **Authentication**: JWT tokens
- **File Storage**: Configurable (Local filesystem for dev, AWS S3 for production)
- **Containerization**: Docker

### Frontend
- **Framework**: React with TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React Context API
- **HTTP Client**: Axios
- **File Upload**: React Dropzone
- **Build Tool**: Vite

## System Architecture

![System Architecture Diagram](c:/Users/divjain7/Downloads/Architure%20Diagram.svg)

The above diagram illustrates the high-level architecture of the Dropbox-like application, showing the interactions between the frontend, backend, database, and file storage services (local or AWS S3). It highlights the flow of authentication, file upload/download, and data management across system components.

## Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Files Table
```sql
CREATE TABLE files (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size BIGINT NOT NULL,
    content_type VARCHAR(100) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    storage_type VARCHAR(20) DEFAULT 'local', -- 'local' or 's3'
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_deleted BOOLEAN DEFAULT FALSE,
    INDEX(user_id),
    INDEX(file_type),
    INDEX(upload_date)
);
```

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh JWT token
- `GET /auth/me` - Get current user info

### File Operations
- `POST /files/upload` - Upload file
- `GET /files` - List user files (with pagination, filtering)
- `GET /files/{file_id}` - Get file metadata
- `GET /files/{file_id}/download` - Download file
- `DELETE /files/{file_id}` - Delete file

## Project Structure

```
dropbox-clone/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   └── file.py
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   ├── user.py
│   │   │   └── file.py
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── auth.py
│   │   │   └── files.py
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── auth_service.py
│   │   │   ├── file_service.py
│   │   │   └── storage_service.py
│   │   └── utils/
│   │       ├── __init__.py
│   │       ├── security.py
│   │       └── validators.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── docker-compose.yml
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileUpload.tsx
│   │   │   ├── FileList.tsx
│   │   │   ├── FilePreview.tsx
│   │   │   └── Layout.tsx
│   │   ├── contexts/
│   │   │   ├── AuthContext.tsx
│   │   │   └── FileContext.tsx
│   │   ├── pages/
│   │   │   ├── Home.tsx
│   │   │   ├── Login.tsx
│   │   │   └── Register.tsx
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── utils/
│   │   │   └── helpers.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.ts
│   └── Dockerfile
└── README.md
```

## Key Features Implementation

### File Upload
- Drag and drop interface using React Dropzone
- File type validation (txt, jpg, png, json, pdf)
- File size limits (configurable)
- Progress indicators
- Multiple file upload support

### File Management
- Grid/List view toggle
- File filtering by type
- Search functionality
- Sorting options (name, date, size)
- Pagination for large file lists

### File Preview
- Text files: Syntax highlighting
- Images: Thumbnail and full-size view
- JSON: Formatted display
- PDF: Embedded viewer
- Download option for all files

### Storage Service
```python
class StorageService:
    def __init__(self, storage_type: str):
        self.storage_type = storage_type
    
    async def upload_file(self, file, filename: str) -> str:
        if self.storage_type == "local":
            return await self._upload_local(file, filename)
        elif self.storage_type == "s3":
            return await self._upload_s3(file, filename)
    
    async def download_file(self, file_path: str):
        # Implementation for both local and S3
        pass
    
    async def delete_file(self, file_path: str):
        # Implementation for both local and S3
        pass
```

## Security Considerations

1. **Authentication**: JWT tokens with refresh mechanism
2. **File Validation**: MIME type checking, file size limits
3. **Path Traversal Protection**: Sanitize file names
4. **CORS Configuration**: Proper frontend-backend communication
5. **Rate Limiting**: Prevent abuse of upload endpoints
6. **File Access Control**: Users can only access their own files

## Environment Configuration

### Development
- Local PostgreSQL via Docker
- Local file storage
- Debug mode enabled
- Hot reload for both frontend and backend

### Production
- Managed PostgreSQL (AWS RDS/Azure Database)
- AWS S3 for file storage
- Production optimizations
- SSL/HTTPS enforcement

## Deployment Strategy

1. **Development**: Docker Compose for local development
2. **Production**: Separate containers for frontend/backend
3. **Database**: Managed service (AWS RDS, Azure Database)
4. **File Storage**: AWS S3 with proper IAM policies
5. **Load Balancing**: Nginx reverse proxy
6. **Monitoring**: Health checks and logging

## Performance Optimizations

1. **Database Indexing**: On user_id, file_type, upload_date
2. **File Streaming**: For large file downloads
3. **Pagination**: For file listings
4. **Caching**: Redis for session management
5. **CDN**: For static assets and file delivery
6. **Compression**: Gzip for API responses

## Testing Strategy

1. **Backend**: Unit tests for services, integration tests for APIs
2. **Frontend**: Component tests with React Testing Library
3. **E2E**: Playwright for critical user flows
4. **Load Testing**: For file upload/download endpoints