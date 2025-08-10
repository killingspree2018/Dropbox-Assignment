from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging
from app.config import settings
from app.database import create_tables
from app.api.auth import router as auth_router
from app.api.files import router as files_router

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan events
    """
    # Startup
    logger.info("Starting up Dropbox-like API...")
    
    # Create database tables
    try:
        create_tables()
        logger.info("Database tables created successfully")
    except Exception as e:
        logger.error(f"Failed to create database tables: {e}")
        raise
    
    # Create upload directory for local storage
    if settings.storage_type == "local":
        import os
        os.makedirs(settings.upload_dir, exist_ok=True)
        logger.info(f"Upload directory created: {settings.upload_dir}")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Dropbox-like API...")


# Create FastAPI application
app = FastAPI(
    title="Dropbox-like File Storage API",
    description="A RESTful API for file upload, storage, and management",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


# Global exception handler
@app.exception_handler(HTTPException)
async def http_exception_handler(request, exc):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": True,
            "message": exc.detail,
            "status_code": exc.status_code
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": True,
            "message": "Internal server error",
            "status_code": 500
        }
    )


# Include routers
app.include_router(auth_router)
app.include_router(files_router)


# Root endpoint
@app.get("/")
async def root():
    """
    Root endpoint with API information
    """
    return {
        "message": "Dropbox-like File Storage API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc",
        "status": "running"
    }


# Health check endpoint
@app.get("/health")
async def health_check():
    """
    Health check endpoint
    """
    return {
        "status": "healthy",
        "service": "dropbox-api",
        "version": "1.0.0",
        "storage_type": settings.storage_type
    }


# API info endpoint
@app.get("/info")
async def api_info():
    """
    API configuration information
    """
    return {
        "storage_type": settings.storage_type,
        "max_file_size": settings.max_file_size,
        "allowed_file_types": list(settings.allowed_file_extensions),
        "upload_limits": {
            "max_file_size_mb": settings.max_file_size / (1024 * 1024),
            "allowed_extensions": list(settings.allowed_file_extensions)
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )