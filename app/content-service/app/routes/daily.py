from fastapi import APIRouter, HTTPException
from datetime import date
import random

from ..db import get_pool
from ..models.content import DailyPlan, ContentItem, Track, Level

router = APIRouter(prefix="/daily-training", tags=["daily"])

DAILY_QUIZ_COUNT = 5  # 2 new concept + 2 weak areas + 1 old review


@router.get("/{user_id}", response_model=DailyPlan)
async def get_daily_plan(user_id: str):
    pool = await get_pool()

    async with pool.acquire() as conn:
        # 1. Get user's active track + current level
        user_row = await conn.fetchrow(
            """SELECT metadata->>'active_track' AS track,
                      metadata->>'current_level' AS level
               FROM users WHERE id = $1""",
            user_id,
        )
        if not user_row:
            raise HTTPException(status_code=404, detail="User not found")

        track = user_row["track"] or "system_design"
        level = user_row["level"] or "beginner"

        # 2. Get items due for SM-2 review
        review_items = await conn.fetch(
            """SELECT ci.* FROM content_items ci
               JOIN user_content_progress ucp ON ucp.content_id = ci.id
               WHERE ucp.user_id = $1
                 AND ucp.next_review_date <= $2
                 AND ucp.score < 0.7
                 AND ci.type = 'quiz_question'
               ORDER BY ucp.next_review_date ASC
               LIMIT 3""",
            user_id,
            date.today(),
        )

        # 3. Get today's concept (next unseen lesson in path)
        concept_row = await conn.fetchrow(
            """SELECT ci.* FROM content_items ci
               WHERE ci.track = $1 AND ci.level = $2 AND ci.type = 'lesson'
                 AND NOT EXISTS (
                   SELECT 1 FROM user_content_progress ucp
                   WHERE ucp.content_id = ci.id AND ucp.user_id = $3
                     AND ucp.status = 'completed'
                 )
               ORDER BY ci.created_at ASC
               LIMIT 1""",
            track,
            level,
            user_id,
        )

        # 4. Get architecture breakdown (case study component)
        arch_row = await conn.fetchrow(
            """SELECT ci.* FROM content_items ci
               WHERE ci.track = $1 AND ci.level = $2 AND ci.type = 'case_study'
                 AND NOT EXISTS (
                   SELECT 1 FROM user_content_progress ucp
                   WHERE ucp.content_id = ci.id AND ucp.user_id = $3
                     AND ucp.status = 'completed'
                 )
               ORDER BY RANDOM() LIMIT 1""",
            track,
            level,
            user_id,
        )

        # 5. Get system design problem
        problem_row = await conn.fetchrow(
            """SELECT ci.* FROM content_items ci
               WHERE ci.track = $1 AND ci.level = $2 AND ci.type = 'problem'
                 AND NOT EXISTS (
                   SELECT 1 FROM user_content_progress ucp
                   WHERE ucp.content_id = ci.id AND ucp.user_id = $3
                     AND ucp.status = 'completed'
                 )
               ORDER BY RANDOM() LIMIT 1""",
            track,
            level,
            user_id,
        )

        # 6. Fill quiz slots — mix SM-2 reviews with new questions
        needed = max(0, DAILY_QUIZ_COUNT - len(review_items))
        new_quiz_rows = await conn.fetch(
            """SELECT ci.* FROM content_items ci
               WHERE ci.track = $1 AND ci.level = $2 AND ci.type = 'quiz_question'
                 AND NOT EXISTS (
                   SELECT 1 FROM user_content_progress ucp
                   WHERE ucp.content_id = ci.id AND ucp.user_id = $3
                 )
               ORDER BY RANDOM() LIMIT $4""",
            track,
            level,
            user_id,
            needed,
        )

        all_quiz = list(review_items) + list(new_quiz_rows)
        random.shuffle(all_quiz)

    def row_to_item(row) -> ContentItem | None:
        if not row:
            return None
        return ContentItem(
            id=row["id"],
            slug=row["slug"],
            type=row["type"],
            track=row["track"],
            level=row["level"],
            title=row["title"],
            concept_tags=row["concept_tags"] or [],
            prerequisites=row["prerequisites"] or [],
            estimated_minutes=row["estimated_minutes"],
            xp_reward=row["xp_reward"],
            content_url=row.get("content_url"),
            content_body=row.get("content_body"),
            metadata=dict(row["metadata"] or {}),
            created_at=row["created_at"],
        )

    quiz_items = [row_to_item(r) for r in all_quiz if r]
    all_items = [concept_row, arch_row, problem_row] + all_quiz
    total_minutes = sum((r["estimated_minutes"] or 5) for r in all_items if r)
    total_xp = sum((r["xp_reward"] or 10) for r in all_items if r)

    return DailyPlan(
        user_id=user_id,
        date=str(date.today()),
        concept=row_to_item(concept_row),
        architecture_breakdown=row_to_item(arch_row),
        system_design_problem=row_to_item(problem_row),
        quiz_questions=quiz_items,
        total_estimated_minutes=total_minutes,
        total_xp_available=total_xp,
    )
