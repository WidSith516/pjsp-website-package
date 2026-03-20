from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_db
from ..models import CollectedClue, PageClue

router = APIRouter(prefix="/clues", tags=["clues"])


class PageClueOut(BaseModel):
    id: str
    page_url: str
    clue_id: str
    clue_text: str | None = None
    is_collectible: bool

    class Config:
        from_attributes = True


@router.get("/page", response_model=list[PageClueOut])
async def get_page_clues(
    page_url: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PageClueOut]:
    stmt = select(PageClue).where(PageClue.page_url == page_url)
    result = await db.execute(stmt)
    clues = result.scalars().all()
    return [PageClueOut.from_orm(c) for c in clues]


class CollectedClueOut(BaseModel):
    clue_id: str

    class Config:
        from_attributes = True


@router.get("/collected", response_model=list[CollectedClueOut])
async def get_collected_clues(
    session_id: str,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[CollectedClueOut]:
    stmt = select(CollectedClue).where(CollectedClue.session_id == session_id)
    result = await db.execute(stmt)
    rows = result.scalars().all()
    return [CollectedClueOut(clue_id=row.clue_id) for row in rows]


class CollectClueRequest(BaseModel):
    session_id: str
    clue_id: str


@router.post("/collect")
async def collect_clue(
    payload: CollectClueRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> dict:
    # naive insert; unique constraint should be handled at DB level if desired
    collected = CollectedClue(
        id=f"{payload.session_id}-{payload.clue_id}",
        session_id=payload.session_id,
        clue_id=payload.clue_id,
    )
    db.add(collected)
    await db.commit()
    return {"ok": True}

