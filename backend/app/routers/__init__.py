from app.routers.auth import router as auth_router
from app.routers.tasks import router as tasks_router
from app.routers.settings import router as settings_router
from app.routers.files import router as files_router

__all__ = [
    "auth_router",
    "tasks_router",
    "settings_router",
    "files_router",
]
