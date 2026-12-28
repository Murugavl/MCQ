import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from ..auth import require_admin
from ..database import get_db
from ..question_identity import question_duplicate_key
from ..schemas import BulkDeleteRequest, BulkImportRequest, QuestionDraft, QuestionModel

router = APIRouter(prefix="/questions", tags=["Questions"])

SEED_PATH = Path(__file__).resolve().parent.parent.parent / "data" / "questions_seed.json"


def _strip_mongo_id(doc: dict[str, Any]) -> dict[str, Any]:
    doc.pop("_id", None)
    return doc


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.get("", response_model=list[dict[str, Any]])
def list_questions(category: str | None = None) -> list[dict[str, Any]]:
    db = get_db()
    query: dict[str, Any] = {}
    if category:
        query["category"] = category
    docs = list(db.questions.find(query, {"_id": 0}).sort("createdAt", 1))
    return docs


@router.post("", response_model=QuestionModel, status_code=status.HTTP_201_CREATED)
def create_question(
    draft: QuestionDraft,
    _: str = Depends(require_admin),
) -> dict[str, Any]:
    db = get_db()
    now = _now_iso()
    doc: dict[str, Any] = {
        "id": f"q-{uuid4()}",
        "text": draft.text.strip(),
        "options": {
            "A": draft.options.A.strip(),
            "B": draft.options.B.strip(),
            "C": draft.options.C.strip(),
            "D": draft.options.D.strip(),
        },
        "correctAnswer": draft.correctAnswer,
        "explanation": draft.explanation.strip() if draft.explanation and draft.explanation.strip() else None,
        "context": draft.context.strip() if draft.context and draft.context.strip() else None,
        "contextImageUrl": draft.contextImageUrl.strip() if draft.contextImageUrl and draft.contextImageUrl.strip() else None,
        "contextImageAlt": draft.contextImageAlt.strip() if draft.contextImageAlt and draft.contextImageAlt.strip() else None,
        "category": draft.category.strip() if draft.category and draft.category.strip() else None,
        "subcategory": draft.subcategory.strip() if draft.subcategory and draft.subcategory.strip() else None,
        "subtopic": draft.subtopic.strip() if draft.subtopic and draft.subtopic.strip() else None,
        "createdAt": now,
        "updatedAt": now,
    }
    if doc["explanation"] is None:
        doc.pop("explanation")
    if doc["context"] is None:
        doc.pop("context")
    if doc["contextImageUrl"] is None:
        doc.pop("contextImageUrl")
    if doc["contextImageAlt"] is None:
        doc.pop("contextImageAlt")
    if doc["category"] is None:
        doc.pop("category")
    if doc["subcategory"] is None:
        doc.pop("subcategory")
    if doc["subtopic"] is None:
        doc.pop("subtopic")
    db.questions.insert_one(dict(doc))
    return doc


@router.post("/bulk")
def bulk_import_questions(
    payload: BulkImportRequest,
    _: str = Depends(require_admin),
) -> dict[str, Any]:
    db = get_db()
    existing_questions = {
        question_duplicate_key(doc)
        for doc in db.questions.find(
            {},
            {"_id": 0, "text": 1, "options": 1, "context": 1, "contextImageUrl": 1},
        )
    }
    now = _now_iso()
    to_insert: list[dict[str, Any]] = []
    skipped = 0

    for draft in payload.questions:
        doc_options = {
            "A": draft.options.A.strip(),
            "B": draft.options.B.strip(),
            "C": draft.options.C.strip(),
            "D": draft.options.D.strip(),
        }
        identity = question_duplicate_key(
            {
                "text": draft.text,
                "options": doc_options,
                "context": draft.context,
                "contextImageUrl": draft.contextImageUrl,
            }
        )
        if payload.skipDuplicates and identity in existing_questions:
            skipped += 1
            continue
        existing_questions.add(identity)
        doc: dict[str, Any] = {
            "id": f"q-{uuid4()}",
            "text": draft.text.strip(),
            "options": doc_options,
            "correctAnswer": draft.correctAnswer,
            "createdAt": now,
            "updatedAt": now,
        }
        if draft.explanation and draft.explanation.strip():
            doc["explanation"] = draft.explanation.strip()
        if draft.context and draft.context.strip():
            doc["context"] = draft.context.strip()
        if draft.contextImageUrl and draft.contextImageUrl.strip():
            doc["contextImageUrl"] = draft.contextImageUrl.strip()
        if draft.contextImageAlt and draft.contextImageAlt.strip():
            doc["contextImageAlt"] = draft.contextImageAlt.strip()
        if draft.category and draft.category.strip():
            doc["category"] = draft.category.strip()
        if draft.subcategory and draft.subcategory.strip():
            doc["subcategory"] = draft.subcategory.strip()
        if draft.subtopic and draft.subtopic.strip():
            doc["subtopic"] = draft.subtopic.strip()
        to_insert.append(doc)

    if to_insert:
        db.questions.insert_many([dict(d) for d in to_insert])

    return {
        "added": len(to_insert),
        "skipped": skipped,
        "questions": [_strip_mongo_id(d) for d in to_insert],
    }


@router.put("/{question_id}")
def update_question(
    question_id: str,
    draft: QuestionDraft,
    _: str = Depends(require_admin),
) -> dict[str, Any]:
    db = get_db()
    existing = db.questions.find_one({"id": question_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")

    updates: dict[str, Any] = {
        "text": draft.text.strip(),
        "options": {
            "A": draft.options.A.strip(),
            "B": draft.options.B.strip(),
            "C": draft.options.C.strip(),
            "D": draft.options.D.strip(),
        },
        "correctAnswer": draft.correctAnswer,
        "updatedAt": _now_iso(),
    }
    unsets: dict[str, Any] = {}
    if draft.explanation and draft.explanation.strip():
        updates["explanation"] = draft.explanation.strip()
    else:
        unsets["explanation"] = ""

    for field in ("context", "contextImageUrl", "contextImageAlt"):
        value = getattr(draft, field)
        if value and value.strip():
            updates[field] = value.strip()
        else:
            unsets[field] = ""

    if draft.category and draft.category.strip():
        updates["category"] = draft.category.strip()
    else:
        unsets["category"] = ""
    if draft.subcategory and draft.subcategory.strip():
        updates["subcategory"] = draft.subcategory.strip()
    else:
        unsets["subcategory"] = ""
    if draft.subtopic and draft.subtopic.strip():
        updates["subtopic"] = draft.subtopic.strip()
    else:
        unsets["subtopic"] = ""

    mongo_update: dict[str, Any] = {"$set": updates}
    if unsets:
        mongo_update["$unset"] = unsets

    db.questions.update_one({"id": question_id}, mongo_update)
    updated = db.questions.find_one({"id": question_id}, {"_id": 0})
    assert updated is not None
    return updated


@router.post("/bulk-delete")
def bulk_delete_questions(
    payload: BulkDeleteRequest,
    _: str = Depends(require_admin),
) -> dict[str, int]:
    db = get_db()
    if not payload.ids:
        return {"deleted": 0}
    result = db.questions.delete_many({"id": {"$in": payload.ids}})
    # Remove deleted IDs from seenQuestionIds pool
    db.progress.update_one(
        {"key": "default"},
        {"$pull": {"seenQuestionIds": {"$in": payload.ids}}},
    )
    return {"deleted": result.deleted_count}


@router.delete("/{question_id}")
def delete_question(
    question_id: str,
    _: str = Depends(require_admin),
) -> dict[str, bool]:
    db = get_db()
    result = db.questions.delete_one({"id": question_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    db.progress.update_one(
        {"key": "default"},
        {"$pull": {"seenQuestionIds": question_id}},
    )
    return {"deleted": True}


@router.post("/reset")
def reset_to_seed_questions(_: str = Depends(require_admin)) -> dict[str, Any]:
    if not SEED_PATH.exists():
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Seed file backend/data/questions_seed.json not found.",
        )
    seed_questions = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    db = get_db()
    db.questions.delete_many({})
    if seed_questions:
        db.questions.insert_many([dict(q) for q in seed_questions])
    db.progress.update_one(
        {"key": "default"},
        {"$set": {"seenQuestionIds": []}},
        upsert=True,
    )
    return {"count": len(seed_questions), "questions": seed_questions}
