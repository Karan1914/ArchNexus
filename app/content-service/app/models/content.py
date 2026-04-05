from enum import Enum
from typing import Optional
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel


class ContentType(str, Enum):
    lesson = "lesson"
    problem = "problem"
    case_study = "case_study"
    quiz_question = "quiz_question"
    exercise = "exercise"


class Track(str, Enum):
    system_design = "system_design"
    ml_system_design = "ml_system_design"
    genai = "genai"


class Level(str, Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"
    expert = "expert"


class ContentItem(BaseModel):
    id: UUID
    slug: str
    type: ContentType
    track: Track
    level: Level
    title: str
    concept_tags: list[str]
    prerequisites: list[UUID]
    estimated_minutes: int
    xp_reward: int
    content_url: Optional[str]
    content_body: Optional[str]
    metadata: dict
    created_at: datetime


class QuizQuestion(BaseModel):
    id: UUID
    question: str
    options: list[str]          # 4 options
    correct_index: int          # 0-3
    explanation: str
    concept_tags: list[str]


class QuizSubmission(BaseModel):
    question_id: UUID
    selected_index: int
    time_spent_seconds: int


class QuizResult(BaseModel):
    correct: bool
    correct_index: int
    explanation: str
    xp_earned: int


class DailyPlan(BaseModel):
    user_id: str
    date: str
    concept: Optional[ContentItem]
    architecture_breakdown: Optional[ContentItem]
    system_design_problem: Optional[ContentItem]
    quiz_questions: list[ContentItem]
    total_estimated_minutes: int
    total_xp_available: int
