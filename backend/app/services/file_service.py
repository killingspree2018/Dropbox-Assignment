import logging
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import desc, asc, func, or_
from fastapi import HTTPException, UploadFile, status
from app.models.file import File
from app.models.user import User
from app.schemas.file import FileFilter, FileList, FileStats
from app.utils.validators import validate_upload_file, generate_unique_filename
from app.services.storage_service import storage_service

# Configure logger
logger = logging.getLogger(__name__)


class FileService:
    @staticmethod
    async def upload_file(db: Session, file: UploadFile, user_id: int) -> File:
        """
        Upload a file for a user
        """
        # Validate file
        file_info = validate_upload_file(file)
        
        # Generate unique filename
        unique_filename = generate_unique_filename(file_info["original_filename"], user_id)
        
        # Create file path (organize by user_id and date)
        from datetime import datetime
        date_path = datetime.now().strftime("%Y/%m")
        file_path = f"{user_id}/{date_path}/{unique_filename}"
        
        try:
            # Upload to storage
            storage_path = await storage_service.upload_file(file, file_path)
            
            # Create database record
            db_file = File(
                user_id=user_id,
                filename=unique_filename,
                original_filename=file_info["original_filename"],
                file_type=file_info["file_extension"],
                file_size=file_info["file_size"],
                content_type=file_info["content_type"],
                file_path=storage_path,
                storage_type=storage_service.storage_type
            )
            
            db.add(db_file)
            db.commit()
            db.refresh(db_file)
            
            return db_file
            
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to upload file: {str(e)}"
            )

    @staticmethod
    def get_user_files(db: Session, user_id: int, filters: FileFilter) -> FileList:
        """
        Get paginated list of user files with filtering and sorting
        """
        query = db.query(File).filter(
            File.user_id == user_id,
            File.is_deleted == False
        )
        
        # Apply filters
        if filters.file_type:
            query = query.filter(File.file_type == filters.file_type)
        
        if filters.search:
            search_term = f"%{filters.search}%"
            query = query.filter(
                or_(
                    File.original_filename.ilike(search_term),
                    File.filename.ilike(search_term)
                )
            )
        
        # Apply sorting
        sort_column = getattr(File, filters.sort_by, File.upload_date)
        if filters.sort_order == "desc":
            query = query.order_by(desc(sort_column))
        else:
            query = query.order_by(asc(sort_column))
        
        # Get total count
        total = query.count()
        
        # Apply pagination
        offset = (filters.page - 1) * filters.per_page
        files = query.offset(offset).limit(filters.per_page).all()
        
        # Calculate total pages
        total_pages = (total + filters.per_page - 1) // filters.per_page
        
        return FileList(
            files=files,
            total=total,
            page=filters.page,
            per_page=filters.per_page,
            total_pages=total_pages
        )

    @staticmethod
    def get_file_by_id(db: Session, file_id: int, user_id: int) -> Optional[File]:
        """
        Get a specific file by ID (only if it belongs to the user)
        """
        return db.query(File).filter(
            File.id == file_id,
            File.user_id == user_id,
            File.is_deleted == False
        ).first()

    @staticmethod
    async def download_file(db: Session, file_id: int, user_id: int) -> Tuple[bytes, str, str]:
        """
        Download a file
        Returns (file_content, filename, content_type)
        """
        # Get file record
        file_record = FileService.get_file_by_id(db, file_id, user_id)
        
        if not file_record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        try:
            # Download from storage
            file_content = await storage_service.download_file(file_record.file_path)
            
            return (
                file_content,
                file_record.original_filename,
                file_record.content_type
            )
            
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to download file: {str(e)}"
            )

    @staticmethod
    async def delete_file(db: Session, file_id: int, user_id: int) -> bool:
        """
        Delete a file (soft delete in database, actual delete from storage)
        """
        # Get file record
        file_record = FileService.get_file_by_id(db, file_id, user_id)
        
        if not file_record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found"
            )
        
        try:
            # Delete from storage
            await storage_service.delete_file(file_record.file_path)
            
            # Soft delete in database
            file_record.is_deleted = True
            db.commit()
            
            return True
            
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to delete file: {str(e)}"
            )

    @staticmethod
    def get_file_stats(db: Session, user_id: int) -> FileStats:
        """
        Get file statistics for a user
        """
        # Total files and size
        stats_query = db.query(
            func.count(File.id).label('total_files'),
            func.sum(File.file_size).label('total_size')
        ).filter(
            File.user_id == user_id,
            File.is_deleted == False
        ).first()
        
        total_files = stats_query.total_files or 0
        total_size = stats_query.total_size or 0
        
        # File types distribution
        file_types_query = db.query(
            File.file_type,
            func.count(File.id).label('count')
        ).filter(
            File.user_id == user_id,
            File.is_deleted == False
        ).group_by(File.file_type).all()
        
        file_types = {ft.file_type: ft.count for ft in file_types_query}
        
        # Recent uploads (last 10)
        recent_uploads = db.query(File).filter(
            File.user_id == user_id,
            File.is_deleted == False
        ).order_by(desc(File.upload_date)).limit(10).all()
        
        return FileStats(
            total_files=total_files,
            total_size=total_size,
            file_types=file_types,
            recent_uploads=recent_uploads
        )

    @staticmethod
    async def get_file_content_for_preview(db: Session, file_id: int, user_id: int) -> Optional[str]:
        """
        Get file content for preview (only for text files)
        """
        logger.info(f"Attempting to get file content for preview: file_id={file_id}, user_id={user_id}")
        
        file_record = FileService.get_file_by_id(db, file_id, user_id)
        
        if not file_record:
            logger.warning(f"File not found for preview: file_id={file_id}, user_id={user_id}")
            return None
            
        if not file_record.is_text:
            logger.info(f"File is not a text file, skipping preview: file_id={file_id}, file_type={file_record.file_type}")
            return None
        
        try:
            logger.info(f"Downloading file content for preview: file_id={file_id}, file_path={file_record.file_path}")
            file_content = await storage_service.download_file(file_record.file_path)
            logger.info(f"Successfully downloaded file content: file_id={file_id}, content_size={len(file_content)} bytes")
            
            # Try to decode as text
            try:
                decoded_content = file_content.decode('utf-8')
                logger.info(f"Successfully decoded file content as UTF-8: file_id={file_id}")
                return decoded_content
            except UnicodeDecodeError as e:
                logger.warning(f"Failed to decode as UTF-8, trying latin-1: file_id={file_id}, error={str(e)}")
                try:
                    decoded_content = file_content.decode('latin-1')
                    logger.info(f"Successfully decoded file content as latin-1: file_id={file_id}")
                    return decoded_content
                except UnicodeDecodeError as e2:
                    logger.error(f"Failed to decode file content as text: file_id={file_id}, error={str(e2)}")
                    return None
                    
        except Exception as e:
            logger.error(f"Failed to get file content for preview: file_id={file_id}, error={str(e)}", exc_info=True)
            return None

    @staticmethod
    def search_files(db: Session, user_id: int, query: str, limit: int = 20) -> List[File]:
        """
        Search files by filename or content (for text files)
        """
        search_term = f"%{query}%"
        
        return db.query(File).filter(
            File.user_id == user_id,
            File.is_deleted == False,
            or_(
                File.original_filename.ilike(search_term),
                File.filename.ilike(search_term)
            )
        ).order_by(desc(File.upload_date)).limit(limit).all()

    @staticmethod
    def get_files_by_type(db: Session, user_id: int, file_type: str) -> List[File]:
        """
        Get all files of a specific type for a user
        """
        return db.query(File).filter(
            File.user_id == user_id,
            File.file_type == file_type,
            File.is_deleted == False
        ).order_by(desc(File.upload_date)).all()