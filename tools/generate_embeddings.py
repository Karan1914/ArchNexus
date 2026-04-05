#!/usr/bin/env python3
"""
Generate embeddings for all content_items and upsert into Pinecone.

Usage:
  python tools/generate_embeddings.py [--dry-run]

Prerequisites:
  - PostgreSQL running with seeded content (run seed_content.py first)
  - PINECONE_API_KEY and PINECONE_INDEX set in .env
  - ANTHROPIC_API_KEY set (uses voyage-3 via Anthropic for embeddings)

Cost note: Embeddings are cheap (~$0.00002/1K tokens). A full content
library of ~200 items at 1,000 tokens each ≈ $0.004 total.
"""

import asyncio
import asyncpg
import os
import sys
import json
from dotenv import load_dotenv

load_dotenv()

DRY_RUN = "--dry-run" in sys.argv

try:
    from pinecone import Pinecone, ServerlessSpec
    import voyageai
    PINECONE_AVAILABLE = True
    VOYAGE_AVAILABLE = True
except ImportError:
    PINECONE_AVAILABLE = False
    VOYAGE_AVAILABLE = False
    print("[warn] pinecone-client or voyageai not installed. Install with:")
    print("  pip install pinecone-client voyageai")


PINECONE_DIM = 1024  # voyage-3 dimension
BATCH_SIZE = 50


async def generate_embeddings():
    if not PINECONE_AVAILABLE or not VOYAGE_AVAILABLE:
        print("[skip] Missing dependencies. See warning above.")
        return

    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))

    # Fetch all content items
    rows = await conn.fetch(
        """SELECT id, slug, type, track, level, title, concept_tags, content_body, metadata
           FROM content_items ORDER BY created_at ASC"""
    )
    print(f"Found {len(rows)} content items to embed.")

    if DRY_RUN:
        print("[dry-run] Would embed the above items. Exiting.")
        await conn.close()
        return

    # Init Pinecone
    pc = Pinecone(api_key=os.getenv("PINECONE_API_KEY"))
    index_name = os.getenv("PINECONE_INDEX", "architectiq-content")

    if index_name not in [i.name for i in pc.list_indexes()]:
        pc.create_index(
            name=index_name,
            dimension=PINECONE_DIM,
            metric="cosine",
            spec=ServerlessSpec(cloud="aws", region="us-east-1"),
        )
        print(f"Created Pinecone index: {index_name}")

    index = pc.Index(index_name)
    vo = voyageai.Client(api_key=os.getenv("VOYAGE_API_KEY", ""))

    # Process in batches
    upserted = 0
    for i in range(0, len(rows), BATCH_SIZE):
        batch = rows[i : i + BATCH_SIZE]

        texts = []
        for row in batch:
            # Concatenate title + tags + first 500 chars of body for embedding
            body_preview = (row["content_body"] or "")[:500]
            tags = ", ".join(row["concept_tags"] or [])
            text = f"{row['title']}\n{tags}\n{body_preview}"
            texts.append(text)

        # Get embeddings via Voyage AI
        result = vo.embed(texts, model="voyage-3", input_type="document")
        embeddings = result.embeddings

        # Upsert to Pinecone
        vectors = []
        for row, embedding in zip(batch, embeddings):
            metadata = {
                "title": row["title"],
                "type": row["type"],
                "track": row["track"],
                "level": row["level"],
                "concept_tags": row["concept_tags"] or [],
                "content": (row["content_body"] or "")[:1000],
                "problem_id": str(row["id"]),
            }
            vectors.append({"id": str(row["id"]), "values": embedding, "metadata": metadata})

        index.upsert(vectors=vectors, namespace=row["track"])
        upserted += len(vectors)
        print(f"  Upserted {upserted}/{len(rows)} embeddings...")

    print(f"\nDone. {upserted} embeddings upserted to Pinecone index '{index_name}'.")
    await conn.close()


if __name__ == "__main__":
    asyncio.run(generate_embeddings())
