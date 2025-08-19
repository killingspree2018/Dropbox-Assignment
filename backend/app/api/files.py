from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from io import BytesIO
from app.database import get_db
from app.schemas.user import UserResponse
from app.schemas.file import FileResponse, FileList, FileFilter, FileStats
from app.services.file_service import FileService
from app.api.auth import get_current_user

router = APIRouter(prefix="/files", tags=["files"])


@router.post("/upload", response_model=FileResponse, status_code=status.HTTP_201_CREATED)
async def upload_file(
    file: UploadFile = File(...),
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload a file
    """
    try:
        uploaded_file = await FileService.upload_file(db, file, current_user.id)
        return FileResponse.from_orm(uploaded_file)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"File upload failed: {str(e)}"
        )


@router.post("/upload-multiple", response_model=List[FileResponse])
async def upload_multiple_files(
    files: List[UploadFile] = File(...),
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload multiple files
    """
    if len(files) > 10:  # Limit to 10 files at once
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 10 files allowed per upload"
        )
    
    uploaded_files = []
    failed_files = []
    
    for file in files:
        try:
            uploaded_file = await FileService.upload_file(db, file, current_user.id)
            uploaded_files.append(FileResponse.from_orm(uploaded_file))
        except Exception as e:
            failed_files.append({"filename": file.filename, "error": str(e)})
    
    if failed_files and not uploaded_files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"All files failed to upload: {failed_files}"
        )
    
    # Return successful uploads (could also return partial success info)
    return uploaded_files


@router.get("", response_model=FileList)
async def list_files(
    file_type: Optional[str] = Query(None, description="Filter by file type"),
    search: Optional[str] = Query(None, description="Search in filenames"),
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(20, ge=1, le=100, description="Items per page"),
    sort_by: str = Query("upload_date", pattern="^(filename|file_size|upload_date|file_type)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get paginated list of user files with filtering and sorting
    """
    filters = FileFilter(
        file_type=file_type,
        search=search,
        page=page,
        per_page=per_page,
        sort_by=sort_by,
        sort_order=sort_order
    )
    
    return FileService.get_user_files(db, current_user.id, filters)


@router.get("/stats", response_model=FileStats)
async def get_file_stats(
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get file statistics for the current user
    """
    return FileService.get_file_stats(db, current_user.id)


@router.get("/{file_id}", response_model=FileResponse)
async def get_file(
    file_id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get file metadata by ID
    """
    file_record = FileService.get_file_by_id(db, file_id, current_user.id)
    
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )
    
    return FileResponse.from_orm(file_record)


@router.get("/{file_id}/download")
async def download_file(
    file_id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Download a file
    """
    try:
        file_content, filename, content_type = await FileService.download_file(
            db, file_id, current_user.id
        )
        
        # Create streaming response
        file_stream = BytesIO(file_content)
        
        return StreamingResponse(
            BytesIO(file_content),
            media_type=content_type,
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "Content-Length": str(len(file_content))
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"File download failed: {str(e)}"
        )


@router.get("/{file_id}/preview")
async def preview_file(
    file_id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Preview file content (for text files and images)
    """
    file_record = FileService.get_file_by_id(db, file_id, current_user.id)
    
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="File not found"
        )
    
    # For text files, return content as text
    if file_record.is_text:
        content = await FileService.get_file_content_for_preview(db, file_id, current_user.id)
        if content is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot preview this file"
            )
        return {"type": "text", "content": content}
    
    # For images, return the file directly
    elif file_record.is_image:
        try:
            file_content, _, content_type = await FileService.download_file(
                db, file_id, current_user.id
            )
            return StreamingResponse(
                BytesIO(file_content),
                media_type=content_type
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Image preview failed: {str(e)}"
            )
    
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File type not supported for preview"
        )


@router.delete("/{file_id}")
async def delete_file(
    file_id: int,
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a file
    """
    try:
        success = await FileService.delete_file(db, file_id, current_user.id)
        
        if success:
            return {"message": "File deleted successfully"}
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"File deletion failed: {str(e)}"
        )


@router.get("/search/{query}")
async def search_files(
    query: str,
    limit: int = Query(20, ge=1, le=100),
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Search files by filename
    """
    files = FileService.search_files(db, current_user.id, query, limit)
    return [FileResponse.from_orm(file) for file in files]


@router.get("/type/{file_type}")
async def get_files_by_type(
    file_type: str,
    current_user: UserResponse = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all files of a specific type
    """
    files = FileService.get_files_by_type(db, current_user.id, file_type)
    return [FileResponse.from_orm(file) for file in files]


# Health check endpoint
@router.get("/health/check")
async def health_check():
    """
    Health check endpoint for files service
    """
    return {"status": "healthy", "service": "files"}