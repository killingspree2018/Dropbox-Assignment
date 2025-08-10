from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List


class FileBase(BaseModel):
    filename: str
    file_type: str
    file_size: int
    content_type: str


class FileUpload(BaseModel):
    filename: str = Field(..., description="Original filename")


class FileResponse(FileBase):
    id: int
    user_id: int
    original_filename: str
    file_path: str
    storage_type: str
    upload_date: datetime
    is_deleted: bool
    
    # Computed properties
    file_extension: str
    is_image: bool
    is_text: bool
    is_document: bool

    class Config:
        from_attributes = True


class FileList(BaseModel):
    files: List[FileResponse]
    total: int
    page: int
    per_page: int
    total_pages: int


class FileFilter(BaseModel):
    file_type: Optional[str] = None
    search: Optional[str] = None
    page: int = Field(default=1, ge=1)
    per_page: int = Field(default=20, ge=1, le=100)
    sort_by: str = Field(default="upload_date", pattern="^(filename|file_size|upload_date|file_type)$")
    sort_order: str = Field(default="desc", pattern="^(asc|desc)$")


class FileStats(BaseModel):
    total_files: int
    total_size: int
    file_types: dict
    recent_uploads: List[FileResponse]