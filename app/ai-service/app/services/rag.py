"""
RAG service: retrieves relevant reference solutions from Pinecone
to inject as context into the evaluation prompt.
Falls back gracefully if Pinecone is unavailable.
"""

import os
from typing import Optional
import anthropic

try:
    from pinecone import Pinecone
    _pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY", ""))
    _index = _pc.Index(os.getenv("PINECONE_INDEX", "architectiq-content"))
    PINECONE_AVAILABLE = True
except Exception:
    PINECONE_AVAILABLE = False

_anthropic = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
EMBED_MODEL = "claude-haiku-4-5-20251001"  # used for query embedding via voyage (or mock)


async def get_reference_context(
    problem_id: str,
    candidate_answer: str,
    top_k: int = 3,
) -> str:
    """
    Fetch top-k relevant reference solutions from Pinecone
    for the given problem. Returns formatted context string.
    """
    if not PINECONE_AVAILABLE:
        return ""

    try:
        # Use problem_id as the namespace filter
        results = _index.query(
            vector=await _embed_text(candidate_answer),
            top_k=top_k,
            filter={"problem_id": {"$eq": problem_id}},
            include_metadata=True,
        )

        if not results.matches:
            return ""

        sections = []
        for match in results.matches:
            meta = match.metadata or {}
            title = meta.get("title", "Reference Solution")
            content = meta.get("content", "")
            sections.append(f"### {title}\n{content}")

        return "\n\n".join(sections)

    except Exception:
        return ""


async def _embed_text(text: str) -> list[float]:
    """
    Placeholder embedding function.
    In production, replace with Voyage AI or OpenAI embeddings.
    Returns a 1536-dim zero vector as a mock.
    """
    return [0.0] * 1536
