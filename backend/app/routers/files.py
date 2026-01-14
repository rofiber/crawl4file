import os
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.models import get_db, User, CrawlTask, CrawledFile
from app.services.auth import get_current_user

router = APIRouter(prefix="/api/files", tags=["Files"])


CSV_TEMPLATE = """url,category
https://www.example.com/page1,
https://www.example.com/page2,
https://www.example.com/documents/file.pdf,
"""


@router.get("/template/url.csv")
async def download_csv_template():
    return Response(
        content=CSV_TEMPLATE,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=url.csv"}
    )


@router.get("/download/{file_id}")
async def download_file(
    file_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    crawled_file = db.query(CrawledFile).filter(CrawledFile.id == file_id).first()
    
    if not crawled_file:
        raise HTTPException(status_code=404, detail="File not found")
    
    task = db.query(CrawlTask).filter(
        CrawlTask.id == crawled_file.task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if not crawled_file.local_path or not os.path.exists(crawled_file.local_path):
        raise HTTPException(status_code=404, detail="File not found on disk")
    
    return FileResponse(
        path=crawled_file.local_path,
        filename=crawled_file.file_name,
        media_type="application/octet-stream"
    )


@router.get("/browse/{task_id}")
async def browse_task_files(
    task_id: int,
    path: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if not task.local_folder_path:
        raise HTTPException(status_code=404, detail="No local folder for this task")
    
    base_path = task.local_folder_path
    full_path = os.path.join(base_path, path) if path else base_path
    
    if not full_path.startswith(base_path):
        raise HTTPException(status_code=403, detail="Access denied")
    
    if not os.path.exists(full_path):
        raise HTTPException(status_code=404, detail="Path not found")
    
    if os.path.isfile(full_path):
        return FileResponse(
            path=full_path,
            filename=os.path.basename(full_path),
            media_type="application/octet-stream"
        )
    
    items = []
    for item in os.listdir(full_path):
        item_path = os.path.join(full_path, item)
        relative_path = os.path.relpath(item_path, base_path)
        items.append({
            "name": item,
            "path": relative_path,
            "is_directory": os.path.isdir(item_path),
            "size": os.path.getsize(item_path) if os.path.isfile(item_path) else None
        })
    
    return {
        "current_path": path or "/",
        "items": sorted(items, key=lambda x: (not x["is_directory"], x["name"]))
    }
