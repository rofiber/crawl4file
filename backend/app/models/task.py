from sqlalchemy import Column, Integer, String, Boolean, DateTime, Text, JSON, ForeignKey, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import enum
from app.models.database import Base


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class CrawlTask(Base):
    __tablename__ = "crawl_tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    task_name = Column(String(255), nullable=True)
    target_url = Column(String(1000), nullable=False)
    use_csv = Column(Boolean, default=False)
    csv_file_path = Column(String(500), nullable=True)
    
    status = Column(String(50), default=TaskStatus.PENDING.value)
    progress = Column(Integer, default=0)
    total_urls = Column(Integer, default=0)
    processed_urls = Column(Integer, default=0)
    
    expected_file_count = Column(Integer, nullable=True)
    actual_file_count = Column(Integer, default=0)
    
    file_types = Column(JSON, nullable=True)
    
    storage_type = Column(String(50), default="local")
    local_folder_name = Column(String(255), nullable=True)
    local_folder_path = Column(String(500), nullable=True)
    google_drive_folder_name = Column(String(255), nullable=True)
    google_drive_folder_id = Column(String(255), nullable=True)
    google_drive_folder_link = Column(String(500), nullable=True)
    
    enable_email_notification = Column(Boolean, default=True)
    notification_email = Column(String(255), nullable=True)
    
    error_message = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    started_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    
    files = relationship("CrawledFile", back_populates="task")


class CrawledFile(Base):
    __tablename__ = "crawled_files"
    
    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("crawl_tasks.id"), nullable=False)
    
    source_url = Column(String(1000), nullable=False)
    file_name = Column(String(500), nullable=False)
    file_extension = Column(String(50), nullable=False)
    file_category = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=True)
    
    local_path = Column(String(500), nullable=True)
    google_drive_id = Column(String(255), nullable=True)
    google_drive_link = Column(String(500), nullable=True)
    
    downloaded_at = Column(DateTime(timezone=True), server_default=func.now())
    
    task = relationship("CrawlTask", back_populates="files")
