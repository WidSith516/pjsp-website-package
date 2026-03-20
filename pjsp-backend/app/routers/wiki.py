from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_db

router = APIRouter(prefix="/wiki", tags=["wiki"])


class WikiPageOut(BaseModel):
    id: int
    page_id: str
    page_url: str
    title: str
    subtitle: str | None = None
    content: str | None = None
    classification: str
    breadcrumbs: dict | None = None
    required_level: int
    is_active: bool

    class Config:
        from_attributes = True


async def get_wiki_model():
    # 占位：后续可引入真实 SQLAlchemy 模型
    from sqlalchemy import table, column, Integer, String, Boolean

    return table(
        "wiki_pages",
        column("id", Integer),
        column("page_id", String),
        column("page_url", String),
        column("title", String),
        column("subtitle", String),
        column("content", String),
        column("classification", String),
        column("breadcrumbs", String),
        column("required_level", Integer),
        column("is_active", Boolean),
    )


@router.get("/pages/{page_id}", response_model=WikiPageOut)
async def get_wiki_page(
    page_id: str,
    db: AsyncSession = Depends(get_db),
):
    WikiTable = await get_wiki_model()
    stmt = (
        select(WikiTable)
        .where(WikiTable.c.page_id == page_id)
        .where(WikiTable.c.is_active.is_(True))
    )
    result = await db.execute(stmt)
    row = result.mappings().first()
    if not row:
        raise HTTPException(status_code=404, detail="Wiki page not found")
    return row

