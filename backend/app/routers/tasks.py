import os
import asyncio
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session

from app.config import settings
from app.models import get_db, User, CrawlTask, CrawledFile, TaskStatus
from app.schemas import TaskCreate, TaskResponse, TaskProgress, CrawledFileResponse, FILE_TYPES
from app.services.auth import get_current_user
from app.services.crawler import run_crawl_task, extract_domain_name
from app.services.google_drive import setup_task_google_drive_folder

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


@router.post("/", response_model=TaskResponse)
async def create_task(
    task_data: TaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    folder_name = task_data.local_folder_name or extract_domain_name(task_data.target_url)
    local_folder_path = os.path.join(settings.STORAGE_BASE_PATH, folder_name)
    
    google_drive_folder_id = None
    google_drive_folder_link = None
    
    if task_data.storage_type in ["google_drive", "both"]:
        gd_folder_name = task_data.google_drive_folder_name or folder_name
        google_drive_folder_id, google_drive_folder_link = await setup_task_google_drive_folder(
            db, gd_folder_name
        )
    
    task = CrawlTask(
        user_id=current_user.id,
        task_name=task_data.task_name,
        target_url=task_data.target_url,
        use_csv=task_data.use_csv,
        expected_file_count=task_data.expected_file_count,
        file_types=task_data.file_types or FILE_TYPES,
        storage_type=task_data.storage_type,
        local_folder_name=folder_name,
        local_folder_path=local_folder_path,
        google_drive_folder_name=task_data.google_drive_folder_name or folder_name,
        google_drive_folder_id=google_drive_folder_id,
        google_drive_folder_link=google_drive_folder_link,
        enable_email_notification=task_data.enable_email_notification,
        notification_email=task_data.notification_email or current_user.email,
        status=TaskStatus.PENDING.value,
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    background_tasks.add_task(run_crawl_task_wrapper, db, task.id)
    
    return task


async def run_crawl_task_wrapper(db: Session, task_id: int):
    await run_crawl_task(db, task_id)


@router.post("/{task_id}/upload-csv")
async def upload_csv(
    task_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.status != TaskStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Task already started")
    
    csv_dir = os.path.join(settings.STORAGE_BASE_PATH, "csv_uploads")
    os.makedirs(csv_dir, exist_ok=True)
    
    csv_path = os.path.join(csv_dir, f"task_{task_id}_{file.filename}")
    
    content = await file.read()
    with open(csv_path, "wb") as f:
        f.write(content)
    
    task.use_csv = True
    task.csv_file_path = csv_path
    db.commit()
    
    return {"message": "CSV uploaded successfully", "path": csv_path}


@router.get("/", response_model=List[TaskResponse])
async def list_tasks(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tasks = db.query(CrawlTask).filter(
        CrawlTask.user_id == current_user.id
    ).order_by(CrawlTask.created_at.desc()).offset(skip).limit(limit).all()
    
    return tasks


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return task


@router.get("/{task_id}/progress", response_model=TaskProgress)
async def get_task_progress(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return TaskProgress(
        id=task.id,
        status=task.status,
        progress=task.progress,
        total_urls=task.total_urls,
        processed_urls=task.processed_urls,
        actual_file_count=task.actual_file_count,
        error_message=task.error_message,
    )


@router.get("/{task_id}/files", response_model=List[CrawledFileResponse])
async def get_task_files(
    task_id: int,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    query = db.query(CrawledFile).filter(CrawledFile.task_id == task_id)
    
    if category:
        query = query.filter(CrawledFile.file_category == category)
    
    files = query.all()
    return files


@router.post("/{task_id}/cancel")
async def cancel_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    if task.status not in [TaskStatus.PENDING.value, TaskStatus.RUNNING.value]:
        raise HTTPException(status_code=400, detail="Task cannot be cancelled")
    
    task.status = TaskStatus.CANCELLED.value
    db.commit()
    
    return {"message": "Task cancelled"}


@router.delete("/{task_id}")
async def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    task = db.query(CrawlTask).filter(
        CrawlTask.id == task_id,
        CrawlTask.user_id == current_user.id
    ).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    db.query(CrawledFile).filter(CrawledFile.task_id == task_id).delete()
    db.delete(task)
    db.commit()
    
    return {"message": "Task deleted"}
