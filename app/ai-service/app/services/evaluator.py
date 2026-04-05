"""
Architecture evaluation service using Anthropic Claude with SSE streaming.
Falls back to OpenAI GPT-4o if Anthropic is unavailable.
"""

import json
import os
from typing import AsyncGenerator

import anthropic
from openai import AsyncOpenAI

from ..prompts.evaluation_prompt import (
    SYSTEM_PROMPT,
    build_evaluation_prompt,
    HINT_PROMPT_TEMPLATE,
)

_anthropic = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
_openai = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY", ""))

# Model tiers — match the cost strategy from the planning docs
EVAL_MODEL = "claude-sonnet-4-6"           # deep critique
HINT_MODEL = "claude-haiku-4-5-20251001"   # hints and simple interactions
FALLBACK_MODEL = "gpt-4o"


async def stream_evaluation(
    problem_title: str,
    problem_description: str,
    candidate_answer: str,
    candidate_level: str,
    reference_context: str = "",
) -> AsyncGenerator[str, None]:
    """
    Stream architecture evaluation as SSE-compatible text chunks.
    Each chunk is a partial JSON token from Claude.
    The final accumulated text is valid JSON matching EVALUATION_SCHEMA.
    """
    prompt = build_evaluation_prompt(
        problem_title=problem_title,
        problem_description=problem_description,
        candidate_answer=candidate_answer,
        candidate_level=candidate_level,
        reference_context=reference_context,
    )

    try:
        async with _anthropic.messages.stream(
            model=EVAL_MODEL,
            max_tokens=2048,
            temperature=0,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": prompt}],
        ) as stream:
            async for text in stream.text_stream:
                yield text

    except anthropic.APIStatusError as e:
        # Fallback to OpenAI
        yield from await _openai_fallback(prompt)


async def _openai_fallback(prompt: str) -> AsyncGenerator[str, None]:
    stream = await _openai.chat.completions.create(
        model=FALLBACK_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ],
        temperature=0,
        max_tokens=2048,
        stream=True,
    )
    async for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


async def get_hint(
    problem_title: str,
    problem_description: str,
    current_thinking: str,
    hint_level: int,
) -> str:
    """Non-streaming hint — uses Haiku for cost efficiency."""
    prompt = HINT_PROMPT_TEMPLATE.format(
        problem_title=problem_title,
        problem_description=problem_description,
        current_thinking=current_thinking,
        hint_level=hint_level,
    )

    message = await _anthropic.messages.create(
        model=HINT_MODEL,
        max_tokens=300,
        temperature=0.3,
        messages=[{"role": "user", "content": prompt}],
    )
    return message.content[0].text
