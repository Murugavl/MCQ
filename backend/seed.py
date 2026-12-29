"""Idempotently add missing questions from the bundled bank to MongoDB Atlas.

Loads all 4,338 questions from backend/data/questions_seed.json
and ensures the bcrypt-hashed admin user from backend/.env exists.

Usage:
    cd backend
    python seed.py
"""

import json
from datetime import datetime, timezone
from pathlib import Path

from app.auth import hash_password
from app.config import settings
from app.database import close_mongo, connect_to_mongo, get_db
from app.question_identity import question_duplicate_key

SEED_PATH = Path(__file__).resolve().parent / "data" / "questions_seed.json"


def main() -> None:
    if not settings.has_real_mongo_uri:
        print("ERROR: Please set a real MONGODB_URI in backend/.env before running seed.py.")
        raise SystemExit(1)

    if not connect_to_mongo():
        print("ERROR: Could not connect to MongoDB Atlas. Check MONGODB_URI and Atlas Network Access.")
        raise SystemExit(1)

    db = get_db()

    # 1. Seed / update admin user using credentials from .env
    password_hash = hash_password(settings.ADMIN_PASSWORD)
    db.admins.update_one(
        {"username": settings.ADMIN_USERNAME},
        {
            "$set": {
                "username": settings.ADMIN_USERNAME,
                "passwordHash": password_hash,
                "role": "admin",
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            },
            "$setOnInsert": {
                "createdAt": datetime.now(timezone.utc).isoformat(),
            },
        },
        upsert=True,
    )
    print(f"Admin account ready: username='{settings.ADMIN_USERNAME}'")

    # 2. Apply the requested category rename without changing question content.
    category_migration = db.questions.update_many(
        {"category": "RRB Station Master"},
        {
            "$set": {
                "category": "Data Analysis and Interpretation",
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    if category_migration.modified_count:
        print(
            "Renamed the category on "
            f"{category_migration.modified_count} existing question(s)."
        )

    # 3. Insert only questions with new IDs and content.
    if not SEED_PATH.exists():
        print(f"ERROR: Seed file not found at {SEED_PATH}")
        close_mongo()
        raise SystemExit(1)

    seed_questions = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    existing_questions = list(
        db.questions.find(
            {},
            {
                "_id": 0,
                "id": 1,
                "text": 1,
                "options": 1,
                "context": 1,
                "contextImageUrl": 1,
            },
        )
    )
    existing_ids = {doc["id"] for doc in existing_questions if doc.get("id")}
    existing_content = {question_duplicate_key(doc) for doc in existing_questions}
    new_docs = []
    for question in seed_questions:
        identity = question_duplicate_key(question)
        if question["id"] in existing_ids or identity in existing_content:
            continue
        new_docs.append(dict(question))
        existing_ids.add(question["id"])
        existing_content.add(identity)

    if new_docs:
        db.questions.insert_many(new_docs)
    print(
        f"Seed complete: inserted {len(new_docs)} new question(s), "
        f"skipped {len(seed_questions) - len(new_docs)} already present by ID or content. "
        f"Total in DB: {db.questions.count_documents({})}"
    )

    close_mongo()


if __name__ == "__main__":
    main()
