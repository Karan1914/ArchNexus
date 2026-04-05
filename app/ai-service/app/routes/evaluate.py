from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional
import json
import asyncpg
import os

from ..services.evaluator import stream_evaluation
from ..services.rag import get_reference_context

router = APIRouter(prefix="/ai", tags=["ai"])

DATABASE_URL = os.getenv("DATABASE_URL")
CORE_API_URL = os.getenv("CORE_API_URL", "http://localhost:3001")

# Rate limits per plan tier
FREE_EVAL_LIFETIME_LIMIT = 3


class EvaluateRequest(BaseModel):
    user_id: str
    problem_id: Optional[str] = None
    problem_title: str
    problem_description: str
    candidate_answer: str
    candidate_level: str = "intermediate"


class HintRequest(BaseModel):
    user_id: str
    problem_title: str
    problem_description: str
    current_thinking: str
    hint_level: int = 1  # 1-3


@router.post("/evaluate")
async def evaluate_architecture(request: EvaluateRequest):
    # Check free tier rate limit
    conn = await asyncpg.connect(DATABASE_URL)
    try:
        user = await conn.fetchrow(
            "SELECT plan_tier FROM users WHERE id = $1", request.user_id
        )
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        if user["plan_tier"] == "free":
            eval_count = await conn.fetchval(
                "SELECT COUNT(*) FROM ai_evaluations WHERE user_id = $1",
                request.user_id,
            )
            if eval_count >= FREE_EVAL_LIFETIME_LIMIT:
                raise HTTPException(
                    status_code=402,
                    detail={
                        "error": "free_limit_reached",
                        "message": f"Free tier includes {FREE_EVAL_LIFETIME_LIMIT} AI evaluations. Upgrade to Premium for unlimited.",
                    },
                )

        # Log evaluation (pre-insert, update score after stream)
        eval_id = await conn.fetchval(
            """INSERT INTO ai_evaluations (user_id, content_id, answer_text, model_used)
               VALUES ($1, $2, $3, 'claude-sonnet-4-6') RETURNING id""",
            request.user_id,
            request.problem_id,
            request.candidate_answer,
        )
    finally:
        await conn.close()

    # Fetch RAG context
    reference_context = ""
    if request.problem_id:
        reference_context = await get_reference_context(
            request.problem_id, request.candidate_answer
        )

    async def event_stream():
        full_response = ""
        async for chunk in stream_evaluation(
            problem_title=request.problem_title,
            problem_description=request.problem_description,
            candidate_answer=request.candidate_answer,
            candidate_level=request.candidate_level,
            reference_context=reference_context,
        ):
            full_response += chunk
            yield f"data: {json.dumps({'token': chunk})}\n\n"

        # Try to parse and save the final JSON
        try:
            parsed = json.loads(full_response)
            score = parsed.get("overall_score", 0) / 60.0  # normalize to 0-1

            conn = await asyncpg.connect(DATABASE_URL)
            try:
                await conn.execute(
                    """UPDATE ai_evaluations
                       SET score = $1, rubric_scores = $2, feedback_json = $3
                       WHERE id = $4""",
                    score,
                    json.dumps(parsed.get("rubric_scores", {})),
                    json.dumps(parsed),
                    eval_id,
                )
            finally:
                await conn.close()
        except Exception:
            pass

        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
