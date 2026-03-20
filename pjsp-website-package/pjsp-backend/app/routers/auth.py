from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..db import get_db
from ..models import User

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginRequest(BaseModel):
    phone: str
    password: str


class RegisterRequest(BaseModel):
    phone: str
    password: str
    display_name: str | None = None


class UserOut(BaseModel):
    id: str
    phone: str
    user_level: int
    display_name: str | None = None
    session_id: str | None = None
    is_active: bool

    class Config:
        from_attributes = True


@router.post("/login", response_model=UserOut)
async def login(
    payload: LoginRequest, db: Annotated[AsyncSession, Depends(get_db)]
) -> UserOut:
    stmt = select(User).where(User.phone == payload.phone)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="手机号不存在或已被禁用")

    if user.password_hash != payload.password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="密码错误")

    session_id = f"session_{user.id}"
    await db.execute(
        update(User)
        .where(User.id == user.id)
        .values(session_id=session_id)
    )
    await db.commit()

    user.session_id = session_id
    return UserOut.from_orm(user)


@router.post("/register", response_model=UserOut)
async def register(
    payload: RegisterRequest, db: Annotated[AsyncSession, Depends(get_db)]
) -> UserOut:
    from uuid import uuid4

    stmt = select(User).where(User.phone == payload.phone)
    result = await db.execute(stmt)
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="该手机号已被注册")

    user_id = str(uuid4())
    session_id = f"session_{user_id}"
    new_user = User(
        id=user_id,
        phone=payload.phone,
        password_hash=payload.password,
        display_name=payload.display_name or f"用户{payload.phone[-4:]}",
        user_level=1,
        session_id=session_id,
        is_active=True,
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return UserOut.from_orm(new_user)


@router.get("/users/{user_id}", response_model=UserOut)
async def get_user(
    user_id: str, db: Annotated[AsyncSession, Depends(get_db)]
) -> UserOut:
    stmt = select(User).where(User.id == user_id, User.is_active.is_(True))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="用户不存在或已被禁用")
    return UserOut.from_orm(user)

