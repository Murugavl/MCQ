from typing import Any
from fastapi import HTTPException, status
from pymongo import MongoClient, ASCENDING, DESCENDING
from pymongo.database import Database
from pymongo.errors import PyMongoError

from .config import settings

_client: MongoClient[dict[str, Any]] | None = None
_db: Database[dict[str, Any]] | None = None


def connect_to_mongo() -> bool:
    """Attempt to connect to MongoDB Atlas and ensure indexes exist."""
    global _client, _db
    if not settings.has_real_mongo_uri:
        _client = None
        _db = None
        return False

    try:
        client: MongoClient[dict[str, Any]] = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
        )
        client.admin.command("ping")
        db = client[settings.MONGODB_DB_NAME]

        # Ensure helpful indexes (idempotent)
        db.questions.create_index([("id", ASCENDING)], unique=True)
        db.questions.create_index([("category", ASCENDING)])
        db.quiz_history.create_index([("id", ASCENDING)], unique=True)
        db.quiz_history.create_index([("completedAt", DESCENDING)])
        db.admins.create_index([("username", ASCENDING)], unique=True)

        _client = client
        _db = db
        return True
    except PyMongoError:
        _client = None
        _db = None
        return False


def close_mongo() -> None:
    global _client, _db
    if _client is not None:
        _client.close()
    _client = None
    _db = None


def is_db_connected() -> bool:
    if _client is None or _db is None:
        return False
    try:
        _client.admin.command("ping")
        return True
    except PyMongoError:
        return False


def get_db() -> Database[dict[str, Any]]:
    if _db is None:
        if not connect_to_mongo():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="MongoDB Atlas is not connected. Set a valid MONGODB_URI in backend/.env and restart the server.",
            )
    assert _db is not None
    return _db
