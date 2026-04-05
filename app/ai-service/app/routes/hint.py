from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ..services.evaluator import get_hint

router = APIRouter(prefix="/ai", tags=["ai"])


class HintRequest(BaseModel):
    user_id: str
    problem_title: str
    problem_description: str
    current_thinking: str
    hint_level: int = 1


@router.post("/hint")
async def get_architecture_hint(request: HintRequest):
    if not 1 <= request.hint_level <= 3:
        raise HTTPException(status_code=400, detail="hint_level must be 1, 2, or 3")

    hint = await get_hint(
        problem_title=request.problem_title,
        problem_description=request.problem_description,
        current_thinking=request.current_thinking,
        hint_level=request.hint_level,
    )
    return {"hint": hint, "level": request.hint_level}
