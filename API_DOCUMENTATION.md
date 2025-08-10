# Dropbox-like File Storage API Documentation

## Overview

This API provides endpoints for user authentication and file management in a Dropbox-like application. The API is built with FastAPI and uses JWT tokens for authentication.

**Base URL**: `http://localhost:8000`
**API Documentation**: `http://localhost:8000/docs` (Swagger UI)
**Alternative Documentation**: `http://localhost:8000/redoc` (ReDoc)

## Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Token Expiration
- Access tokens expire after 30 minutes by default
- Use the refresh endpoint to get a new token

## API Endpoints

### Authentication Endpoints

#### Register User
```http
POST /auth/register
```

**Request Body:**
```json
{
  "username": "string (3-50 chars)",
  "email": "user@example.com",
  "password": "string (6+ chars)"
}
```

**Response (201 Created):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "is_active": true,
    "created_at": "2025-01-01T12:00:00Z",
    "updated_at": "2025-01-01T12:00:00Z"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Username or email already exists
- `422 Unprocessable Entity`: Invalid input data

#### Login User
```http
POST /auth/login
```

**Request Body:**
```json
{
  "username": "johndoe",
  "password": "password123"
}
```

**Response (200 OK):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "is_active": true,
    "created_at": "2025-01-01T12:00:00Z",
    "updated_at": "2025-01-01T12:00:00Z"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Invalid credentials

#### Get Current User
```http
GET /auth/me
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "id": 1,
  "username": "johndoe",
  "email": "john@example.com",
  "is_active": true,
  "created_at": "2025-01-01T12:00:00Z",
  "updated_at": "2025-01-01T12:00:00Z"
}
```

#### Refresh Token
```http
POST /auth/refresh
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": 1,
    "username": "johndoe",
    "email": "john@example.com",
    "is_active": true,
    "created_at": "2025-01-01T12:00:00Z",
    "updated_at": "2025-01-01T12:00:00Z"
  }
}
```

#### Logout
```http
POST /auth/logout
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "message": "Successfully logged out"
}
```

### File Management Endpoints

#### Upload File
```http
POST /files/upload
```

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body:**
```
file: <binary-file-data>
```

**Response (201 Created):**
```json
{
  "id": 1,
  "user_id": 1,
  "filename": "1_20250101_120000_abc12345_document.pdf",
  "original_filename": "document.pdf",
  "file_type": "pdf",
  "file_size": 1048576,
  "content_type": "application/pdf",
  "file_path": "1/2025/01/1_20250101_120000_abc12345_document.pdf",
  "storage_type": "local",
  "upload_date": "2025-01-01T12:00:00Z",
  "is_deleted": false,
  "file_extension": "pdf",
  "is_image": false,
  "is_text": false,
  "is_document": true
}
```

**Error Responses:**
- `400 Bad Request`: Invalid file type or size
- `413 Payload Too Large`: File exceeds size limit

#### Upload Multiple Files
```http
POST /files/upload-multiple
```

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body:**
```
files: <multiple-binary-files>
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "filename": "1_20250101_120000_abc12345_document1.pdf",
    "original_filename": "document1.pdf",
    // ... other file properties
  },
  {
    "id": 2,
    "user_id": 1,
    "filename": "1_20250101_120001_def67890_document2.txt",
    "original_filename": "document2.txt",
    // ... other file properties
  }
]
```

#### List Files
```http
GET /files
```

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `file_type` (optional): Filter by file extension (e.g., "pdf", "txt")
- `search` (optional): Search in filenames
- `page` (optional): Page number (default: 1)
- `per_page` (optional): Items per page (default: 20, max: 100)
- `sort_by` (optional): Sort field ("filename", "file_size", "upload_date", "file_type")
- `sort_order` (optional): Sort order ("asc", "desc")

**Example:**
```http
GET /files?file_type=pdf&search=document&page=1&per_page=10&sort_by=upload_date&sort_order=desc
```

**Response (200 OK):**
```json
{
  "files": [
    {
      "id": 1,
      "user_id": 1,
      "filename": "1_20250101_120000_abc12345_document.pdf",
      "original_filename": "document.pdf",
      "file_type": "pdf",
      "file_size": 1048576,
      "content_type": "application/pdf",
      "file_path": "1/2025/01/1_20250101_120000_abc12345_document.pdf",
      "storage_type": "local",
      "upload_date": "2025-01-01T12:00:00Z",
      "is_deleted": false,
      "file_extension": "pdf",
      "is_image": false,
      "is_text": false,
      "is_document": true
    }
  ],
  "total": 1,
  "page": 1,
  "per_page": 20,
  "total_pages": 1
}
```

#### Get File Metadata
```http
GET /files/{file_id}
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "id": 1,
  "user_id": 1,
  "filename": "1_20250101_120000_abc12345_document.pdf",
  "original_filename": "document.pdf",
  "file_type": "pdf",
  "file_size": 1048576,
  "content_type": "application/pdf",
  "file_path": "1/2025/01/1_20250101_120000_abc12345_document.pdf",
  "storage_type": "local",
  "upload_date": "2025-01-01T12:00:00Z",
  "is_deleted": false,
  "file_extension": "pdf",
  "is_image": false,
  "is_text": false,
  "is_document": true
}
```

**Error Responses:**
- `404 Not Found`: File not found or doesn't belong to user

#### Download File
```http
GET /files/{file_id}/download
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```
Content-Type: <original-content-type>
Content-Disposition: attachment; filename=<original-filename>
Content-Length: <file-size>

<binary-file-data>
```

**Error Responses:**
- `404 Not Found`: File not found or doesn't belong to user

#### Preview File
```http
GET /files/{file_id}/preview
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response for Text Files (200 OK):**
```json
{
  "type": "text",
  "content": "File content as string..."
}
```

**Response for Images (200 OK):**
```
Content-Type: image/jpeg (or appropriate image type)

<binary-image-data>
```

**Error Responses:**
- `400 Bad Request`: File type not supported for preview
- `404 Not Found`: File not found or doesn't belong to user

#### Delete File
```http
DELETE /files/{file_id}
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "message": "File deleted successfully"
}
```

**Error Responses:**
- `404 Not Found`: File not found or doesn't belong to user

#### Get File Statistics
```http
GET /files/stats
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
{
  "total_files": 25,
  "total_size": 52428800,
  "file_types": {
    "pdf": 10,
    "txt": 8,
    "jpg": 5,
    "png": 2
  },
  "recent_uploads": [
    {
      "id": 25,
      "user_id": 1,
      "filename": "1_20250101_120000_abc12345_latest.pdf",
      "original_filename": "latest.pdf",
      // ... other file properties
    }
  ]
}
```

#### Search Files
```http
GET /files/search/{query}
```

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `limit` (optional): Maximum results (default: 20, max: 100)

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "filename": "1_20250101_120000_abc12345_document.pdf",
    "original_filename": "document.pdf",
    // ... other file properties
  }
]
```

#### Get Files by Type
```http
GET /files/type/{file_type}
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response (200 OK):**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "filename": "1_20250101_120000_abc12345_document.pdf",
    "original_filename": "document.pdf",
    // ... other file properties
  }
]
```

### Health Check Endpoints

#### API Health Check
```http
GET /health
```

**Response (200 OK):**
```json
{
  "status": "healthy",
  "service": "dropbox-api",
  "version": "1.0.0",
  "storage_type": "local"
}
```

#### API Information
```http
GET /info
```

**Response (200 OK):**
```json
{
  "storage_type": "local",
  "max_file_size": 50000000,
  "allowed_file_types": ["txt", "json", "jpg", "jpeg", "png", "pdf", "doc", "docx"],
  "upload_limits": {
    "max_file_size_mb": 50,
    "allowed_extensions": ["txt", "json", "jpg", "jpeg", "png", "pdf", "doc", "docx"]
  }
}
```

## Error Handling

### Standard Error Response Format
```json
{
  "error": true,
  "message": "Error description",
  "status_code": 400
}
```

### Common HTTP Status Codes
- `200 OK`: Request successful
- `201 Created`: Resource created successfully
- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Authentication required or invalid
- `403 Forbidden`: Access denied
- `404 Not Found`: Resource not found
- `413 Payload Too Large`: File size exceeds limit
- `422 Unprocessable Entity`: Validation error
- `500 Internal Server Error`: Server error

## File Upload Constraints

### Supported File Types
- **Text**: txt, json
- **Images**: jpg, jpeg, png
- **Documents**: pdf, doc, docx

### File Size Limits
- Maximum file size: 50MB (configurable)
- Multiple file upload: Maximum 10 files per request

### File Naming
- Files are automatically renamed with unique identifiers
- Original filename is preserved in metadata
- Format: `{user_id}_{timestamp}_{uuid}_{original_name}`

## Rate Limiting

Currently, no rate limiting is implemented, but it's recommended for production use.

## CORS Configuration

The API supports CORS for the following origins:
- `http://localhost:3000` (React development server)
- `http://localhost:5173` (Vite development server)

## Security Features

1. **JWT Authentication**: Secure token-based authentication
2. **Password Hashing**: Bcrypt for password security
3. **File Validation**: Type and size validation
4. **Path Traversal Protection**: Secure file handling
5. **User Isolation**: Users can only access their own files

## Examples

### Complete Upload and Download Flow

1. **Register/Login:**
```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username": "johndoe", "password": "password123"}'
```

2. **Upload File:**
```bash
curl -X POST "http://localhost:8000/files/upload" \
  -H "Authorization: Bearer <your-token>" \
  -F "file=@document.pdf"
```

3. **List Files:**
```bash
curl -X GET "http://localhost:8000/files" \
  -H "Authorization: Bearer <your-token>"
```

4. **Download File:**
```bash
curl -X GET "http://localhost:8000/files/1/download" \
  -H "Authorization: Bearer <your-token>" \
  -o downloaded_file.pdf
```

### JavaScript/TypeScript Example

```typescript
// Login
const loginResponse = await fetch('http://localhost:8000/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'johndoe', password: 'password123' })
});
const { access_token } = await loginResponse.json();

// Upload file
const formData = new FormData();
formData.append('file', fileInput.files[0]);

const uploadResponse = await fetch('http://localhost:8000/files/upload', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${access_token}` },
  body: formData
});
const uploadedFile = await uploadResponse.json();

// List files
const filesResponse = await fetch('http://localhost:8000/files', {
  headers: { 'Authorization': `Bearer ${access_token}` }
});
const filesList = await filesResponse.json();
```

## Development and Testing

### Running the API
```bash
# Start with Docker Compose
docker-compose up -d

# Or run locally
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Interactive Documentation
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

### Testing with curl
See the examples above for common curl commands.

---

**Last Updated**: January 2025
**API Version**: 1.0.0