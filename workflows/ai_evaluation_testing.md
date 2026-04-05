# Workflow: AI Evaluation Testing

## Objective
Test and iterate on the AI evaluation system to ensure:
1. Scores are calibrated correctly by level
2. Feedback is specific and actionable
3. The model doesn't hallucinate technology facts
4. Consistent scores across repeated runs (temperature=0)

---

## Running a Manual Evaluation Test

```bash
# Start the AI service
cd app/ai-service
uvicorn app.main:app --reload --port 3003
```

Then POST to the evaluate endpoint:

```bash
curl -X POST http://localhost:3003/ai/evaluate \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "test-user-uuid",
    "problem_title": "Design a URL Shortener",
    "problem_description": "Design a scalable URL shortening service...",
    "candidate_answer": "I would use a hash function to generate short codes, store in MySQL, and add Redis for caching redirects.",
    "candidate_level": "beginner"
  }' | grep "data:" | head -20
```

---

## Score Calibration Test Cases

Run the same answer through all four levels. Expected results:

| Level | Same Answer | Expected Score Range |
|-------|-------------|---------------------|
| beginner | "Redis cache + MySQL + hash function" | 28–35/60 |
| intermediate | same | 22–28/60 |
| advanced | same | 15–22/60 |
| expert | same | 10–18/60 |

If a beginner answer scores higher than 40 at expert level, the calibration prompt needs tightening.

---

## Consistency Test

Run the same answer 5 times at temperature=0. All 5 `overall_score` values should be identical.

```python
import asyncio
from app.services.evaluator import stream_evaluation
import json

async def test_consistency():
    scores = []
    for i in range(5):
        accumulated = ""
        async for chunk in stream_evaluation(
            problem_title="Design a URL Shortener",
            problem_description="...",
            candidate_answer="I would use Redis + PostgreSQL with a base62 encoding...",
            candidate_level="intermediate",
        ):
            accumulated += chunk
        result = json.loads(accumulated)
        scores.append(result["overall_score"])
        print(f"Run {i+1}: {result['overall_score']}")

    assert len(set(scores)) == 1, f"Inconsistent scores: {scores}"
    print("PASS: All scores identical")

asyncio.run(test_consistency())
```

---

## Hallucination Check

For every new case study added to the platform, verify the AI doesn't invent technical facts.

Test procedure:
1. Submit a vague answer: `"Netflix uses Spark and MongoDB for recommendations"`
2. Check that the feedback doesn't validate `MongoDB` without noting it's not what Netflix actually uses
3. If hallucination is detected, add the correct fact to `SYSTEM_PROMPT` as a pinned constraint

---

## Prompt Iteration Process

When scores or feedback quality are off:

1. Edit `app/ai-service/app/prompts/evaluation_prompt.py`
2. Change the `RUBRIC_DESCRIPTION` or `build_evaluation_prompt()` function
3. Re-run calibration tests
4. Document the change and why in a comment

**Do not** change the model or temperature without running the full consistency suite.
Currently using:
- Evaluation: `claude-sonnet-4-6` at temperature 0
- Hints: `claude-haiku-4-5-20251001` at temperature 0.3

---

## Cost Monitoring

Each evaluation uses ~2,000 input tokens + ~600 output tokens.
At $3/$15 per 1M tokens (Sonnet 4.6 input/output):
- Per evaluation: ~$0.015
- At 100K users, 20% daily eval rate: ~$90/day

If costs spike unexpectedly:
1. Check for prompt caching misses (system prompt should always hit cache)
2. Check for abnormally long candidate answers (add a `MAX_ANSWER_CHARS = 3000` guard)
3. Consider routing simple/short answers to Haiku first
