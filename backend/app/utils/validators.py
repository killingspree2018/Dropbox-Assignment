import re
import os
from typing import Optional
from fastapi import HTTPException, UploadFile
from app.config import settings


def validate_file_type(filename: str) -> bool:
    """
    Validate if file type is allowed
    """
    if not filename or '.' not in filename:
        return False
    
    file_extension = filename.split('.')[-1].lower()
    return file_extension in settings.allowed_file_extensions


def validate_file_size(file_size: int) -> bool:
    """
    Validate if file size is within limits
    """
    return file_size <= settings.max_file_size


def sanitize_filename(filename: str) -> str:
    """
    Sanitize filename to prevent path traversal and other security issues
    """
    if not filename:
        raise HTTPException(status_code=400, detail="Filename cannot be empty")
    
    # Remove path components
    filename = os.path.basename(filename)
    
    # Remove or replace dangerous characters
    # Allow alphanumeric, dots, hyphens, underscores, and spaces
    sanitized = re.sub(r'[^\w\s.-]', '', filename)
    
    # Remove multiple consecutive dots (prevent ../ attacks)
    sanitized = re.sub(r'\.{2,}', '.', sanitized)
    
    # Trim whitespace and dots from start/end
    sanitized = sanitized.strip('. ')
    
    # Ensure filename is not empty after sanitization
    if not sanitized:
        raise HTTPException(status_code=400, detail="Invalid filename")
    
    # Limit filename length
    if len(sanitized) > 255:
        name, ext = os.path.splitext(sanitized)
        sanitized = name[:255-len(ext)] + ext
    
    return sanitized


def validate_upload_file(file: UploadFile) -> dict:
    """
    Comprehensive validation for uploaded files
    Returns file info if valid, raises HTTPException if invalid
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file selected")
    
    # Validate file type
    if not validate_file_type(file.filename):
        allowed_types = ", ".join(settings.allowed_file_extensions)
        raise HTTPException(
            status_code=400, 
            detail=f"File type not allowed. Allowed types: {allowed_types}"
        )
    
    # Get file size
    file.file.seek(0, 2)  # Seek to end
    file_size = file.file.tell()
    file.file.seek(0)  # Reset to beginning
    
    # Validate file size
    if not validate_file_size(file_size):
        max_size_mb = settings.max_file_size / (1024 * 1024)
        raise HTTPException(
            status_code=400, 
            detail=f"File too large. Maximum size: {max_size_mb:.1f}MB"
        )
    
    # Sanitize filename
    sanitized_filename = sanitize_filename(file.filename)
    
    return {
        "original_filename": file.filename,
        "sanitized_filename": sanitized_filename,
        "file_size": file_size,
        "content_type": file.content_type or "application/octet-stream",
        "file_extension": sanitized_filename.split('.')[-1].lower() if '.' in sanitized_filename else ''
    }


def generate_unique_filename(original_filename: str, user_id: int) -> str:
    """
    Generate a unique filename to prevent conflicts
    """
    import uuid
    from datetime import datetime
    
    sanitized = sanitize_filename(original_filename)
    name, ext = os.path.splitext(sanitized)
    
    # Create unique filename with timestamp and UUID
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    unique_id = str(uuid.uuid4())[:8]
    
    unique_filename = f"{user_id}_{timestamp}_{unique_id}_{name}{ext}"
    return unique_filename


def validate_image_file(file_path: str) -> bool:
    """
    Additional validation for image files using PIL
    """
    try:
        from PIL import Image
        with Image.open(file_path) as img:
            img.verify()  # Verify it's a valid image
        return True
    except Exception:
        return False


def get_file_mime_type(filename: str) -> str:
    """
    Get MIME type based on file extension
    """
    import mimetypes
    mime_type, _ = mimetypes.guess_type(filename)
    return mime_type or "application/octet-stream"