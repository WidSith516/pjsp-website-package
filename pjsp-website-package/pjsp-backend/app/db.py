from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from .config import get_settings


class Base(DeclarativeBase):
    pass


settings = get_settings()

# Expect async driver in DATABASE_URL (asyncpg for Postgres, pymysql not async so use sync engine if needed)
if settings.database_url.startswith("mysql://") or settings.database_url.startswith(
    "mysql+pymysql://"
):
    # For MySQL we use sync engine wrapped via async_sessionmaker's sync strategy is not ideal.
    # In production you can switch to async driver when available.
    engine = create_async_engine(
        settings.database_url.replace("mysql://", "mysql+aiomysql://"),
        future=True,
        echo=False,
    )
else:
    engine = create_async_engine(settings.database_url, future=True, echo=False)

AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session

