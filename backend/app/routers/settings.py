from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.models import get_db, User, SystemSettings
from app.schemas import SystemSettingsUpdate, SystemSettingsResponse, FileTypesResponse, FILE_TYPES
from app.services.auth import get_current_user, get_current_admin_user

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("/", response_model=SystemSettingsResponse)
async def get_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    settings = db.query(SystemSettings).first()
    if not settings:
        settings = SystemSettings()
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


@router.put("/", response_model=SystemSettingsResponse)
async def update_settings(
    settings_data: SystemSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    settings = db.query(SystemSettings).first()
    if not settings:
        settings = SystemSettings()
        db.add(settings)
    
    update_data = settings_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if value is not None:
            setattr(settings, key, value)
    
    settings.updated_by = current_user.id
    db.commit()
    db.refresh(settings)
    
    return settings


@router.get("/file-types", response_model=FileTypesResponse)
async def get_file_types():
    return FileTypesResponse(file_types=FILE_TYPES)


@router.post("/test-email")
async def test_email(
    to_email: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    from app.services.email import send_email
    
    settings = db.query(SystemSettings).first()
    if not settings or not settings.smtp_host:
        raise HTTPException(status_code=400, detail="SMTP settings not configured")
    
    success = await send_email(
        to_email=to_email,
        subject="[crawl4file] Test Email",
        body="<h2>Test Email</h2><p>This is a test email from crawl4file.</p>",
        smtp_host=settings.smtp_host,
        smtp_port=settings.smtp_port or 587,
        smtp_user=settings.smtp_user,
        smtp_password=settings.smtp_password,
        from_email=settings.smtp_from_email or settings.smtp_user,
    )
    
    if success:
        return {"message": "Test email sent successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to send test email")


@router.post("/test-google-drive")
async def test_google_drive(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_admin_user)
):
    from app.services.google_drive import get_google_drive_service
    
    service = await get_google_drive_service(db)
    if not service or not service.service:
        raise HTTPException(status_code=400, detail="Google Drive not configured or invalid credentials")
    
    folder_id, folder_link = service.find_or_create_folder("crawl4file_test")
    
    if folder_id:
        return {
            "message": "Google Drive connection successful",
            "test_folder_id": folder_id,
            "test_folder_link": folder_link
        }
    else:
        raise HTTPException(status_code=500, detail="Failed to create test folder")
