import os
from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "crawl4file"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    DATABASE_URL: str = "sqlite:///./crawl4file.db"
    
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7
    
    STORAGE_BASE_PATH: str = "/mwphoton/knowledge/datasheet"
    DEFAULT_FOLDER_NAME: str = "crawl4file"
    
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: Optional[int] = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM_EMAIL: Optional[str] = None
    
    GOOGLE_DRIVE_CREDENTIALS_FILE: Optional[str] = None
    GOOGLE_DRIVE_FOLDER_NAME: str = "knowledge"
    
    CRAWL4AI_LLM_API_KEY: Optional[str] = None
    CRAWL4AI_LLM_PROVIDER: Optional[str] = None
    
    class Config:
        env_file = ".env"
        extra = "allow"


settings = Settings()
