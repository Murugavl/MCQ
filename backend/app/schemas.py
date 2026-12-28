from typing import Any, Literal
from pydantic import BaseModel, Field

OptionKey = Literal["A", "B", "C", "D"]


class QuestionOptions(BaseModel):
    A: str = Field(..., min_length=1)
    B: str = Field(..., min_length=1)
    C: str = Field(..., min_length=1)
    D: str = Field(..., min_length=1)


class QuestionDraft(BaseModel):
    text: str = Field(..., min_length=1)
    options: QuestionOptions
    correctAnswer: OptionKey
    explanation: str | None = None
    context: str | None = None
    contextImageUrl: str | None = None
    contextImageAlt: str | None = None
    category: str | None = None
    subcategory: str | None = None
    subtopic: str | None = None


class QuestionModel(QuestionDraft):
    id: str
    createdAt: str
    updatedAt: str


class BulkImportRequest(BaseModel):
    questions: list[QuestionDraft]
    skipDuplicates: bool = True


class BulkDeleteRequest(BaseModel):
    ids: list[str]


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1)
    password: str = Field(..., min_length=1)


class LoginResponse(BaseModel):
    accessToken: str
    tokenType: str = "bearer"
    username: str


class ProgressUpdateRequest(BaseModel):
    seenQuestionIds: list[str]


class BackupRestoreRequest(BaseModel):
    questions: list[dict[str, Any]] | None = None
    history: list[dict[str, Any]] | None = None
    settings: dict[str, Any] | None = None
    seenQuestionIds: list[str] | None = None
