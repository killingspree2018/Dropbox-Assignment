import os
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database
    database_url: str = "postgresql://dropbox_user:dropbox_password@localhost:5432/dropbox_db"
    
    # Security
    secret_key: str = "your-super-secret-key-change-this-in-production"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # Storage
    storage_type: str = "local"  # "local" or "s3"
    upload_dir: str = "./uploads"
    
    # AWS S3
    aws_access_key_id: Optional[str] = None
    aws_secret_access_key: Optional[str] = None
    aws_bucket_name: Optional[str] = None
    aws_region: str = "us-east-1"
    
    # Redis
    redis_url: str = "redis://localhost:6379"
    
    # File Upload
    max_file_size: int = 50000000  # 50MB
    allowed_file_types: str = "txt,json,jpg,jpeg,png,pdf,doc,docx,xls,xlsx"
    
    # CORS
    allowed_origins: list = ["http://localhost:3000", "http://localhost:5173"]
    
    class Config:
        env_file = ".env"
        case_sensitive = False

    @property
    def allowed_file_extensions(self) -> set:
        return set(ext.strip().lower() for ext in self.allowed_file_types.split(","))


settings = Settings()