#!/usr/bin/env python3
"""
Seed content from Deliverables/ into the PostgreSQL content_items table.

Usage:
  python tools/seed_content.py

Reads all markdown files from Deliverables/case_studies/, Deliverables/genai_system_design/,
and Deliverables/ml_system_design/ and inserts them as content_items.

Also seeds a starter set of quiz questions from metadata in the markdown front-matter
(if present) or generates placeholder quizzes for each case study.
"""

import asyncio
import asyncpg
import os
import re
import json
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

REPO_ROOT = Path(__file__).parent.parent
DELIVERABLES = REPO_ROOT / "Deliverables"

# Map directory → (track, type, level)
CONTENT_DIRS = {
    "case_studies": ("system_design", "case_study", "intermediate"),
    "genai_system_design": ("genai", "lesson", "intermediate"),
    "ml_system_design": ("ml_system_design", "lesson", "intermediate"),
}

# Top-level planning docs → lessons
TOP_LEVEL_DOCS = {
    "02_learning_framework.md": ("system_design", "lesson", "beginner"),
}

QUIZ_XP = 5
LESSON_XP = 20
CASE_STUDY_XP = 30


def extract_title(content: str, filename: str) -> str:
    """Extract the first H1 from markdown, fall back to filename."""
    match = re.search(r"^#\s+(.+)$", content, re.MULTILINE)
    if match:
        return match.group(1).strip()
    return filename.replace("_", " ").replace(".md", "").title()


def slugify(text: str) -> str:
    text = re.sub(r"[^\w\s-]", "", text.lower())
    return re.sub(r"[\s_-]+", "-", text).strip("-")


def extract_concept_tags(content: str) -> list[str]:
    """Pull likely technical terms as tags (simple heuristic)."""
    TECH_TERMS = [
        "redis", "postgresql", "kafka", "cassandra", "elasticsearch",
        "cdn", "load-balancer", "sharding", "replication", "caching",
        "microservices", "api-gateway", "rag", "llm", "vector-database",
        "recommendation", "ranking", "feature-store", "mlops",
        "consistent-hashing", "cap-theorem", "eventual-consistency",
    ]
    content_lower = content.lower()
    return [tag for tag in TECH_TERMS if tag.replace("-", " ") in content_lower or tag in content_lower]


async def seed():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    print("Connected to database.")

    inserted = 0
    skipped = 0

    for dir_name, (track, content_type, level) in CONTENT_DIRS.items():
        dir_path = DELIVERABLES / dir_name
        if not dir_path.exists():
            print(f"  [skip] {dir_path} not found")
            continue

        for md_file in sorted(dir_path.glob("*.md")):
            content = md_file.read_text(encoding="utf-8")
            title = extract_title(content, md_file.stem)
            slug = slugify(f"{track}-{md_file.stem}")
            tags = extract_concept_tags(content)
            xp = CASE_STUDY_XP if content_type == "case_study" else LESSON_XP

            existing = await conn.fetchval(
                "SELECT id FROM content_items WHERE slug = $1", slug
            )
            if existing:
                print(f"  [exists] {slug}")
                skipped += 1
                continue

            await conn.execute(
                """INSERT INTO content_items
                   (slug, type, track, level, title, concept_tags, estimated_minutes, xp_reward, content_body)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)""",
                slug, content_type, track, level, title,
                tags, 12, xp, content,
            )
            print(f"  [insert] {slug} ({track}/{level}/{content_type})")
            inserted += 1

            # Seed 3 placeholder quiz questions per case study
            if content_type == "case_study":
                await seed_placeholder_quiz(conn, slug, title, track, level, content)

    print(f"\nDone. Inserted: {inserted}  |  Skipped: {skipped}")
    await conn.close()


async def seed_placeholder_quiz(
    conn: asyncpg.Connection,
    source_slug: str,
    title: str,
    track: str,
    level: str,
    content: str,
):
    """
    Generate 3 basic multiple-choice questions per case study.
    In production, replace this with Claude-generated questions.
    """
    questions = [
        {
            "question": f"What is the primary scaling challenge in a system like {title.split(':')[0]}?",
            "options": ["Database read throughput", "Write amplification", "Network latency", "Memory pressure"],
            "correct_index": 0,
            "explanation": f"Read throughput is typically the primary challenge for content-heavy systems like {title.split(':')[0]}.",
        },
        {
            "question": f"Which caching strategy is most appropriate for {title.split(':')[0]}?",
            "options": ["Write-through", "Write-back", "Cache-aside (lazy loading)", "No caching"],
            "correct_index": 2,
            "explanation": "Cache-aside (lazy loading) is the most common strategy — data is loaded into cache on first miss.",
        },
        {
            "question": f"What consistency model would you accept for {title.split(':')[0]}'s feed ranking?",
            "options": ["Strong consistency", "Sequential consistency", "Eventual consistency", "Linearizability"],
            "correct_index": 2,
            "explanation": "Eventual consistency is acceptable for ranking/feed systems — a 1-2 second delay in seeing updates is fine.",
        },
    ]

    for q in questions:
        slug = slugify(f"quiz-{source_slug}-{q['question'][:30]}")
        existing = await conn.fetchval("SELECT id FROM content_items WHERE slug = $1", slug)
        if existing:
            continue

        await conn.execute(
            """INSERT INTO content_items
               (slug, type, track, level, title, xp_reward, estimated_minutes, metadata)
               VALUES ($1, 'quiz_question', $2, $3, $4, $5, 2, $6)""",
            slug, track, level, q["question"], QUIZ_XP,
            json.dumps({
                "options": q["options"],
                "correct_index": q["correct_index"],
                "explanation": q["explanation"],
                "source_slug": source_slug,
            }),
        )


if __name__ == "__main__":
    asyncio.run(seed())
