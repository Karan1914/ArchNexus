from fastapi import APIRouter, HTTPException
from uuid import UUID
import httpx
import os

from ..db import get_pool
from ..models.content import QuizSubmission, QuizResult
from ..services.spaced_repetition import update_sm2, score_to_quality, SM2State

router = APIRouter(prefix="/quiz", tags=["quiz"])
CORE_API_URL = os.getenv("CORE_API_URL", "http://localhost:3001")


@router.post("/{question_id}/submit", response_model=QuizResult)
async def submit_quiz_answer(
    question_id: UUID,
    submission: QuizSubmission,
    user_id: str,
):
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """SELECT ci.*, ci.metadata->>'correct_index' AS correct_index,
                      ci.metadata->>'explanation' AS explanation
               FROM content_items ci WHERE ci.id = $1 AND ci.type = 'quiz_question'""",
            question_id,
        )
        if not row:
            raise HTTPException(status_code=404, detail="Question not found")

        correct_index = int(row["correct_index"] or 0)
        correct = submission.selected_index == correct_index
        score = 1.0 if correct else 0.0

        # Update SM-2 state
        progress = await conn.fetchrow(
            """SELECT easiness_factor, interval_days,
                      COALESCE(attempts, 0) AS repetitions
               FROM user_content_progress
               WHERE user_id = $1 AND content_id = $2""",
            user_id,
            question_id,
        )

        state = SM2State(
            easiness_factor=float(progress["easiness_factor"] if progress else 2.5),
            interval_days=int(progress["interval_days"] if progress else 1),
            repetitions=int(progress["repetitions"] if progress else 0),
        )

        quality = score_to_quality(score)
        new_state, next_review = update_sm2(state, quality)

        await conn.execute(
            """INSERT INTO user_content_progress
               (user_id, content_id, status, score, attempts, last_seen_at,
                easiness_factor, interval_days, next_review_date)
               VALUES ($1, $2, 'completed', $3, 1, NOW(), $4, $5, $6)
               ON CONFLICT (user_id, content_id) DO UPDATE SET
                 score = EXCLUDED.score,
                 attempts = user_content_progress.attempts + 1,
                 last_seen_at = NOW(),
                 easiness_factor = $4,
                 interval_days = $5,
                 next_review_date = $6,
                 status = 'completed'""",
            user_id,
            question_id,
            score,
            new_state.easiness_factor,
            new_state.interval_days,
            next_review,
        )

        xp_earned = row["xp_reward"] if correct else max(2, row["xp_reward"] // 5)

        # Grant XP via Core API
        try:
            async with httpx.AsyncClient() as client:
                await client.post(
                    f"{CORE_API_URL}/users/{user_id}/xp",
                    json={"amount": xp_earned, "source": "quiz", "contentId": str(question_id)},
                    timeout=3.0,
                )
        except Exception:
            pass  # XP grant failure is non-fatal

        return QuizResult(
            correct=correct,
            correct_index=correct_index,
            explanation=row["explanation"] or "",
            xp_earned=xp_earned,
        )
