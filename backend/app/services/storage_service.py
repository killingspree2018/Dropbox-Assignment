import os
import aiofiles
from typing import BinaryIO, Optional
from fastapi import UploadFile, HTTPException
from app.config import settings


class StorageService:
    def __init__(self):
        self.storage_type = settings.storage_type
        if self.storage_type == "local":
            self._ensure_upload_dir()
        elif self.storage_type == "s3":
            self._init_s3_client()

    def _ensure_upload_dir(self):
        """Ensure upload directory exists for local storage"""
        os.makedirs(settings.upload_dir, exist_ok=True)

    def _init_s3_client(self):
        """Initialize S3 client for cloud storage"""
        try:
            import boto3
            from botocore.exceptions import NoCredentialsError
            
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=settings.aws_access_key_id,
                aws_secret_access_key=settings.aws_secret_access_key,
                region_name=settings.aws_region
            )
            
            # Test connection
            self.s3_client.head_bucket(Bucket=settings.aws_bucket_name)
            
        except NoCredentialsError:
            raise HTTPException(
                status_code=500, 
                detail="AWS credentials not configured properly"
            )
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to initialize S3 client: {str(e)}"
            )

    async def upload_file(self, file: UploadFile, file_path: str) -> str:
        """
        Upload file to configured storage
        Returns the storage path
        """
        if self.storage_type == "local":
            return await self._upload_local(file, file_path)
        elif self.storage_type == "s3":
            return await self._upload_s3(file, file_path)
        else:
            raise HTTPException(
                status_code=500, 
                detail=f"Unsupported storage type: {self.storage_type}"
            )

    async def _upload_local(self, file: UploadFile, file_path: str) -> str:
        """Upload file to local filesystem"""
        try:
            full_path = os.path.join(settings.upload_dir, file_path)
            
            # Ensure directory exists
            os.makedirs(os.path.dirname(full_path), exist_ok=True)
            
            # Write file
            async with aiofiles.open(full_path, 'wb') as f:
                content = await file.read()
                await f.write(content)
            
            return file_path
            
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to upload file: {str(e)}"
            )

    async def _upload_s3(self, file: UploadFile, file_path: str) -> str:
        """Upload file to AWS S3"""
        try:
            content = await file.read()
            
            self.s3_client.put_object(
                Bucket=settings.aws_bucket_name,
                Key=file_path,
                Body=content,
                ContentType=file.content_type
            )
            
            return file_path
            
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to upload file to S3: {str(e)}"
            )

    async def download_file(self, file_path: str) -> bytes:
        """
        Download file from configured storage
        Returns file content as bytes
        """
        if self.storage_type == "local":
            return await self._download_local(file_path)
        elif self.storage_type == "s3":
            return await self._download_s3(file_path)
        else:
            raise HTTPException(
                status_code=500, 
                detail=f"Unsupported storage type: {self.storage_type}"
            )

    async def _download_local(self, file_path: str) -> bytes:
        """Download file from local filesystem"""
        try:
            full_path = os.path.join(settings.upload_dir, file_path)
            
            if not os.path.exists(full_path):
                raise HTTPException(status_code=404, detail="File not found")
            
            async with aiofiles.open(full_path, 'rb') as f:
                return await f.read()
                
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to download file: {str(e)}"
            )

    async def _download_s3(self, file_path: str) -> bytes:
        """Download file from AWS S3"""
        try:
            response = self.s3_client.get_object(
                Bucket=settings.aws_bucket_name,
                Key=file_path
            )
            return response['Body'].read()
            
        except self.s3_client.exceptions.NoSuchKey:
            raise HTTPException(status_code=404, detail="File not found")
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to download file from S3: {str(e)}"
            )

    async def delete_file(self, file_path: str) -> bool:
        """
        Delete file from configured storage
        Returns True if successful
        """
        if self.storage_type == "local":
            return await self._delete_local(file_path)
        elif self.storage_type == "s3":
            return await self._delete_s3(file_path)
        else:
            raise HTTPException(
                status_code=500, 
                detail=f"Unsupported storage type: {self.storage_type}"
            )

    async def _delete_local(self, file_path: str) -> bool:
        """Delete file from local filesystem"""
        try:
            full_path = os.path.join(settings.upload_dir, file_path)
            
            if os.path.exists(full_path):
                os.remove(full_path)
                return True
            return False
            
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to delete file: {str(e)}"
            )

    async def _delete_s3(self, file_path: str) -> bool:
        """Delete file from AWS S3"""
        try:
            self.s3_client.delete_object(
                Bucket=settings.aws_bucket_name,
                Key=file_path
            )
            return True
            
        except Exception as e:
            raise HTTPException(
                status_code=500, 
                detail=f"Failed to delete file from S3: {str(e)}"
            )

    def get_file_url(self, file_path: str) -> Optional[str]:
        """
        Get public URL for file (mainly for S3)
        Returns None for local storage
        """
        if self.storage_type == "s3":
            return f"https://{settings.aws_bucket_name}.s3.{settings.aws_region}.amazonaws.com/{file_path}"
        return None

    async def file_exists(self, file_path: str) -> bool:
        """Check if file exists in storage"""
        if self.storage_type == "local":
            full_path = os.path.join(settings.upload_dir, file_path)
            return os.path.exists(full_path)
        elif self.storage_type == "s3":
            try:
                self.s3_client.head_object(
                    Bucket=settings.aws_bucket_name,
                    Key=file_path
                )
                return True
            except:
                return False
        return False


# Global storage service instance
storage_service = StorageService()