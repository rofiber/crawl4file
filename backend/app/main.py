from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.config import settings
from app.models import init_db
from app.routers import auth_router, tasks_router, settings_router, files_router

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Web crawler for downloading documents from websites",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(settings_router)
app.include_router(files_router)


@app.on_event("startup")
async def startup_event():
    init_db()
    
    storage_path = settings.STORAGE_BASE_PATH
    if not os.path.exists(storage_path):
        try:
            os.makedirs(storage_path, exist_ok=True)
            os.chmod(storage_path, 0o777)
        except PermissionError:
            pass


@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running"
    }


@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}
