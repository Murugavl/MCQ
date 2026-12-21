import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends

from ..auth import require_admin
from ..database import get_db
from ..schemas import BackupRestoreRequest

router = APIRouter(tags=["Settings & Backup"])

SEED_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "questions_seed.json"

DEFAULT_SETTINGS: dict[str, Any] = {
    "defaultOrder": "random",
    "defaultTimerEnabled": False,
    "defaultDurationMinutes": 15,
    "defaultShowExplanations": True,
    "defaultQuestionCount": 0,
    "keyboardShortcuts": True,
    "confirmBeforeExit": True,
}


@router.get("/settings")
def get_settings() -> dict[str, Any]:
    db = get_db()
    doc = db.settings.find_one({"key": "default"}, {"_id": 0})
    if not doc:
        return dict(DEFAULT_SETTINGS)
    doc.pop("key", None)
    return {**DEFAULT_SETTINGS, **doc}


@router.put("/settings")
def update_settings(payload: dict[str, Any]) -> dict[str, Any]:
    db = get_db()
    merged = {**DEFAULT_SETTINGS, **payload}
    merged.pop("_id", None)
    merged.pop("key", None)
    db.settings.replace_one({"key": "default"}, {"key": "default", **merged}, upsert=True)
    return merged


@router.post("/backup/restore")
def restore_backup(
    payload: BackupRestoreRequest,
    _: str = Depends(require_admin),
) -> dict[str, int]:
    db = get_db()
    questions_count = 0
    history_count = 0

    if isinstance(payload.questions, list):
        db.questions.delete_many({})
        if payload.questions:
            db.questions.insert_many([dict(q) for q in payload.questions])
        questions_count = len(payload.questions)

    if isinstance(payload.history, list):
        db.quiz_history.delete_many({})
        if payload.history:
            db.quiz_history.insert_many([dict(h) for h in payload.history])
        history_count = len(payload.history)

    if isinstance(payload.settings, dict):
        merged = {**DEFAULT_SETTINGS, **payload.settings}
        merged.pop("_id", None)
        merged.pop("key", None)
        db.settings.replace_one({"key": "default"}, {"key": "default", **merged}, upsert=True)

    if isinstance(payload.seenQuestionIds, list):
        unique_ids = list(dict.fromkeys(payload.seenQuestionIds))
        db.progress.update_one(
            {"key": "default"},
            {"$set": {"key": "default", "seenQuestionIds": unique_ids}},
            upsert=True,
        )

    return {"questionsCount": questions_count, "historyCount": history_count}


@router.post("/reset-all")
def reset_all(_: str = Depends(require_admin)) -> dict[str, Any]:
    db = get_db()
    seed_questions = (
        json.loads(SEED_PATH.read_text(encoding="utf-8")) if SEED_PATH.exists() else []
    )
    db.questions.delete_many({})
    if seed_questions:
        db.questions.insert_many([dict(q) for q in seed_questions])
    db.quiz_history.delete_many({})
    db.progress.update_one(
        {"key": "default"},
        {"$set": {"key": "default", "seenQuestionIds": []}},
        upsert=True,
    )
    db.settings.replace_one(
        {"key": "default"},
        {"key": "default", **DEFAULT_SETTINGS},
        upsert=True,
    )
    return {
        "questionsCount": len(seed_questions),
        "settings": DEFAULT_SETTINGS,
    }
