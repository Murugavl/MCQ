from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .auth import ensure_admin_exists
from .config import settings
from .database import close_mongo, connect_to_mongo, is_db_connected
from .routes import auth, history, progress, questions, settings as settings_routes


@asynccontextmanager
async def lifespan(_: FastAPI):
    connected = connect_to_mongo()
    if connected:
        ensure_admin_exists()
    yield
    close_mongo()


app = FastAPI(
    title="PrepDesk MCQ Practice API",
    version="1.0.0",
    description="FastAPI + MongoDB Atlas backend for PrepDesk MCQ Practice Studio",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
def root() -> dict[str, str]:
    return {
        "name": "PrepDesk MCQ Practice API",
        "status": "ok",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
def health_check() -> dict[str, str]:
    if not settings.has_real_mongo_uri:
        return {
            "status": "degraded",
            "database": "unconfigured",
            "message": "Set a valid MONGODB_URI in backend/.env and restart the server.",
        }
    if is_db_connected():
        return {
            "status": "ok",
            "database": "connected",
            "databaseName": settings.MONGODB_DB_NAME,
        }
    return {
        "status": "degraded",
        "database": "disconnected",
        "message": "Could not reach MongoDB Atlas. Check MONGODB_URI and IP access list.",
    }


app.include_router(auth.router, prefix="/api")
app.include_router(questions.router, prefix="/api")
app.include_router(history.router, prefix="/api")
app.include_router(progress.router, prefix="/api")
app.include_router(settings_routes.router, prefix="/api")
