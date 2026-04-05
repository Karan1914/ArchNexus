from fastapi import APIRouter, HTTPException, Query
from uuid import UUID

from ..db import get_pool
from ..models.content import ContentItem, ContentType, Track, Level

router = APIRouter(prefix="/content", tags=["content"])


@router.get("/{content_id}", response_model=ContentItem)
async def get_content(content_id: UUID):
    pool = await get_pool()
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            "SELECT * FROM content_items WHERE id = $1", content_id
        )
        if not row:
            raise HTTPException(status_code=404, detail="Content not found")
        return ContentItem(**dict(row))


@router.get("/", response_model=list[ContentItem])
async def list_content(
    track: Track | None = None,
    level: Level | None = None,
    type: ContentType | None = None,
    limit: int = Query(default=20, le=100),
    offset: int = 0,
):
    pool = await get_pool()
    conditions = []
    params: list = []
    i = 1

    if track:
        conditions.append(f"track = ${i}")
        params.append(track.value)
        i += 1
    if level:
        conditions.append(f"level = ${i}")
        params.append(level.value)
        i += 1
    if type:
        conditions.append(f"type = ${i}")
        params.append(type.value)
        i += 1

    where = "WHERE " + " AND ".join(conditions) if conditions else ""
    params += [limit, offset]

    async with pool.acquire() as conn:
        rows = await conn.fetch(
            f"SELECT * FROM content_items {where} ORDER BY created_at ASC LIMIT ${i} OFFSET ${i+1}",
            *params,
        )
        return [ContentItem(**dict(r)) for r in rows]
