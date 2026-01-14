import os
import json
import logging
from typing import Optional, Tuple
import io

from sqlalchemy.orm import Session
from app.models import SystemSettings

logger = logging.getLogger(__name__)


class GoogleDriveService:
    def __init__(self, credentials_json: str):
        self.credentials_json = credentials_json
        self.service = None
        self._initialize_service()
    
    def _initialize_service(self):
        try:
            from google.oauth2 import service_account
            from googleapiclient.discovery import build
            
            credentials_dict = json.loads(self.credentials_json)
            credentials = service_account.Credentials.from_service_account_info(
                credentials_dict,
                scopes=["https://www.googleapis.com/auth/drive"]
            )
            self.service = build("drive", "v3", credentials=credentials)
            logger.info("Google Drive service initialized")
        except Exception as e:
            logger.error(f"Failed to initialize Google Drive service: {e}")
            self.service = None
    
    def find_or_create_folder(
        self,
        folder_name: str,
        parent_folder_id: Optional[str] = None
    ) -> Tuple[Optional[str], Optional[str]]:
        if not self.service:
            return None, None
        
        try:
            query = f"name='{folder_name}' and mimeType='application/vnd.google-apps.folder' and trashed=false"
            if parent_folder_id:
                query += f" and '{parent_folder_id}' in parents"
            
            results = self.service.files().list(
                q=query,
                spaces="drive",
                fields="files(id, name, webViewLink)"
            ).execute()
            
            files = results.get("files", [])
            
            if files:
                folder = files[0]
                folder_id = folder["id"]
                folder_link = folder.get("webViewLink", f"https://drive.google.com/drive/folders/{folder_id}")
                return folder_id, folder_link
            
            file_metadata = {
                "name": folder_name,
                "mimeType": "application/vnd.google-apps.folder"
            }
            if parent_folder_id:
                file_metadata["parents"] = [parent_folder_id]
            
            folder = self.service.files().create(
                body=file_metadata,
                fields="id, webViewLink"
            ).execute()
            
            folder_id = folder["id"]
            folder_link = folder.get("webViewLink", f"https://drive.google.com/drive/folders/{folder_id}")
            
            logger.info(f"Created folder: {folder_name} ({folder_id})")
            return folder_id, folder_link
            
        except Exception as e:
            logger.error(f"Error finding/creating folder: {e}")
            return None, None
    
    def upload_file(
        self,
        file_path: str,
        folder_id: str,
        file_name: Optional[str] = None
    ) -> Tuple[Optional[str], Optional[str]]:
        if not self.service:
            return None, None
        
        try:
            from googleapiclient.http import MediaFileUpload
            
            if not file_name:
                file_name = os.path.basename(file_path)
            
            file_metadata = {
                "name": file_name,
                "parents": [folder_id]
            }
            
            media = MediaFileUpload(file_path, resumable=True)
            
            file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields="id, webViewLink"
            ).execute()
            
            file_id = file["id"]
            file_link = file.get("webViewLink", f"https://drive.google.com/file/d/{file_id}/view")
            
            logger.info(f"Uploaded file: {file_name} ({file_id})")
            return file_id, file_link
            
        except Exception as e:
            logger.error(f"Error uploading file: {e}")
            return None, None
    
    def upload_file_content(
        self,
        content: bytes,
        file_name: str,
        folder_id: str,
        mime_type: str = "application/octet-stream"
    ) -> Tuple[Optional[str], Optional[str]]:
        if not self.service:
            return None, None
        
        try:
            from googleapiclient.http import MediaIoBaseUpload
            
            file_metadata = {
                "name": file_name,
                "parents": [folder_id]
            }
            
            media = MediaIoBaseUpload(
                io.BytesIO(content),
                mimetype=mime_type,
                resumable=True
            )
            
            file = self.service.files().create(
                body=file_metadata,
                media_body=media,
                fields="id, webViewLink"
            ).execute()
            
            file_id = file["id"]
            file_link = file.get("webViewLink", f"https://drive.google.com/file/d/{file_id}/view")
            
            logger.info(f"Uploaded file: {file_name} ({file_id})")
            return file_id, file_link
            
        except Exception as e:
            logger.error(f"Error uploading file content: {e}")
            return None, None


async def get_google_drive_service(db: Session) -> Optional[GoogleDriveService]:
    settings = db.query(SystemSettings).first()
    if not settings or not settings.google_drive_credentials:
        return None
    
    return GoogleDriveService(settings.google_drive_credentials)


async def setup_task_google_drive_folder(
    db: Session,
    folder_name: str,
    base_folder_name: str = "knowledge"
) -> Tuple[Optional[str], Optional[str]]:
    service = await get_google_drive_service(db)
    if not service:
        return None, None
    
    base_folder_id, _ = service.find_or_create_folder(base_folder_name)
    if not base_folder_id:
        return None, None
    
    return service.find_or_create_folder(folder_name, base_folder_id)
