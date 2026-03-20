from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_db
from ..models import WikiPage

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


class WikiPageCreate(BaseModel):
    page_id: str
    page_url: str | None = None
    title: str
    subtitle: str | None = None
    content: str | None = None
    classification: str = "PUBLIC"
    breadcrumbs: list | None = None
    required_level: int = 1
    is_active: bool = True


class WikiPageUpdate(BaseModel):
    title: str | None = None
    subtitle: str | None = None
    content: str | None = None
    classification: str | None = None
    required_level: int | None = None


@router.get("/pages", response_model=list[WikiPageOut])
async def list_wiki_pages(
    db: Annotated[AsyncSession, Depends(get_db)],
    search: str | None = Query(default=None),
) -> list[WikiPageOut]:
    stmt = select(WikiPage).where(WikiPage.is_active.is_(True)).order_by(WikiPage.title)
    result = await db.execute(stmt)
    pages = list(result.scalars().all())

    if search:
        search_lower = search.lower()
        pages = [
            p
            for p in pages
            if search_lower in (p.title or "").lower()
            or search_lower in (p.content or "").lower()
        ]

    return [WikiPageOut.from_orm(p) for p in pages]


@router.get("/pages/{page_id}", response_model=WikiPageOut)
async def get_wiki_page(
    page_id: str, db: Annotated[AsyncSession, Depends(get_db)]
) -> WikiPageOut:
    stmt = select(WikiPage).where(
        WikiPage.page_id == page_id,
        WikiPage.is_active.is_(True),
    )
    result = await db.execute(stmt)
    page = result.scalar_one_or_none()
    if not page:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="页面未找到")
    return WikiPageOut.from_orm(page)


@router.post("/pages", response_model=WikiPageOut)
async def create_wiki_page(
    payload: WikiPageCreate, db: Annotated[AsyncSession, Depends(get_db)]
) -> WikiPageOut:
    stmt = select(WikiPage).where(WikiPage.page_id == payload.page_id)
    result = await db.execute(stmt)
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="page_id 已存在")
    page_url = payload.page_url or f"/wiki/{payload.page_id}"
    new_page = WikiPage(
        page_id=payload.page_id,
        page_url=page_url,
        title=payload.title,
        subtitle=payload.subtitle,
        content=payload.content,
        classification=payload.classification,
        breadcrumbs=payload.breadcrumbs,
        required_level=payload.required_level,
        is_active=payload.is_active,
    )
    db.add(new_page)
    await db.commit()
    await db.refresh(new_page)
    return WikiPageOut.from_orm(new_page)


@router.put("/pages/{id}", response_model=WikiPageOut)
async def update_wiki_page(
    id: int, payload: WikiPageUpdate, db: Annotated[AsyncSession, Depends(get_db)]
) -> WikiPageOut:
    stmt = select(WikiPage).where(WikiPage.id == id)
    result = await db.execute(stmt)
    page = result.scalar_one_or_none()
    if not page:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="页面未找到")
    if payload.title is not None:
        page.title = payload.title
    if payload.subtitle is not None:
        page.subtitle = payload.subtitle
    if payload.content is not None:
        page.content = payload.content
    if payload.classification is not None:
        page.classification = payload.classification
    if payload.required_level is not None:
        page.required_level = payload.required_level
    await db.commit()
    await db.refresh(page)
    return WikiPageOut.from_orm(page)


@router.delete("/pages/{id}")
async def delete_wiki_page(
    id: int, db: Annotated[AsyncSession, Depends(get_db)]
) -> dict:
    stmt = select(WikiPage).where(WikiPage.id == id)
    result = await db.execute(stmt)
    page = result.scalar_one_or_none()
    if not page:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="页面未找到")
    await db.delete(page)
    await db.commit()
    return {"ok": True}

