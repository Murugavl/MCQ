import re
from collections.abc import Mapping
from typing import Any


def question_duplicate_key(question: Mapping[str, Any]) -> tuple[str, ...]:
    def normalize(value: Any) -> str:
        return re.sub(r"\s+", " ", str(value or "").strip()).lower()

    raw_options = question.get("options")
    options = raw_options if isinstance(raw_options, Mapping) else {}
    return (
        normalize(question.get("text")),
        *(normalize(options.get(key)) for key in ("A", "B", "C", "D")),
        normalize(question.get("context")),
        str(question.get("contextImageUrl") or "").strip(),
    )
