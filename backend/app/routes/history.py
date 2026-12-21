from typing import Any
from fastapi import APIRouter, HTTPException, status

from ..database import get_db

router = APIRouter(prefix="/history", tags=["Quiz History"])


@router.get("", response_model=list[dict[str, Any]])
def list_history(limit: int = 50) -> list[dict[str, Any]]:
    db = get_db()
    safe_limit = min(max(1, limit), 200)
    return list(
        db.quiz_history.find({}, {"_id": 0})
        .sort("completedAt", -1)
        .limit(safe_limit)
    )


@router.post("", status_code=status.HTTP_201_CREATED)
def save_quiz_result(result: dict[str, Any]) -> dict[str, Any]:
    if not result.get("id") or not result.get("completedAt"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Quiz result must include 'id' and 'completedAt'.",
        )
    db = get_db()
    db.quiz_history.replace_one({"id": result["id"]}, dict(result), upsert=True)
    return result


@router.delete("")
def clear_history() -> dict[str, int]:
    db = get_db()
    res = db.quiz_history.delete_many({})
    return {"deleted": res.deleted_count}
