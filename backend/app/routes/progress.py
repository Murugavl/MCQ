from datetime import datetime, timezone
from fastapi import APIRouter

from ..database import get_db
from ..schemas import ProgressUpdateRequest

router = APIRouter(prefix="/progress", tags=["Non-Repeating Question Pool"])


@router.get("")
def get_progress() -> dict[str, list[str]]:
    db = get_db()
    doc = db.progress.find_one({"key": "default"}, {"_id": 0})
    seen = doc.get("seenQuestionIds", []) if doc else []
    if not isinstance(seen, list):
        seen = []
    return {"seenQuestionIds": seen}


@router.put("")
def update_progress(payload: ProgressUpdateRequest) -> dict[str, list[str]]:
    db = get_db()
    # Deduplicate while preserving order
    unique_ids = list(dict.fromkeys(payload.seenQuestionIds))
    db.progress.update_one(
        {"key": "default"},
        {
            "$set": {
                "key": "default",
                "seenQuestionIds": unique_ids,
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )
    return {"seenQuestionIds": unique_ids}


@router.delete("")
def reset_progress() -> dict[str, list[str]]:
    db = get_db()
    db.progress.update_one(
        {"key": "default"},
        {
            "$set": {
                "key": "default",
                "seenQuestionIds": [],
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )
    return {"seenQuestionIds": []}
