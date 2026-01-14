from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class UserBase(BaseModel):
    email: EmailStr
    username: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_admin: bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


class SystemSettingsUpdate(BaseModel):
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = 587
    smtp_user: Optional[str] = None
    smtp_password: Optional[str] = None
    smtp_from_email: Optional[str] = None
    google_drive_credentials: Optional[str] = None
    crawl4ai_llm_api_key: Optional[str] = None
    crawl4ai_llm_provider: Optional[str] = None
    storage_base_path: Optional[str] = None


class SystemSettingsResponse(BaseModel):
    id: int
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_user: Optional[str] = None
    smtp_from_email: Optional[str] = None
    crawl4ai_llm_provider: Optional[str] = None
    storage_base_path: Optional[str] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
