from sqlalchemy import Column, Integer, String, DateTime, Boolean, BigInteger, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class File(Base):
    __tablename__ = "files"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False, index=True)
    file_size = Column(BigInteger, nullable=False)
    content_type = Column(String(100), nullable=False)
    file_path = Column(String(500), nullable=False)
    storage_type = Column(String(20), default="local")  # 'local' or 's3'
    upload_date = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    is_deleted = Column(Boolean, default=False, index=True)

    # Relationship with user
    owner = relationship("User", back_populates="files")

    def __repr__(self):
        return f"<File(id={self.id}, filename='{self.filename}', user_id={self.user_id})>"

    @property
    def file_extension(self):
        """Get file extension from filename"""
        return self.filename.split('.')[-1].lower() if '.' in self.filename else ''

    @property
    def is_image(self):
        """Check if file is an image"""
        image_extensions = {'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'}
        return self.file_extension in image_extensions

    @property
    def is_text(self):
        """Check if file is a text file"""
        text_extensions = {'txt', 'json', 'csv', 'xml', 'html', 'css', 'js', 'py', 'md'}
        return self.file_extension in text_extensions

    @property
    def is_document(self):
        """Check if file is a document"""
        doc_extensions = {'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'}
        return self.file_extension in doc_extensions