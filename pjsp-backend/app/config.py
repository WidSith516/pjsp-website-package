import os
from functools import lru_cache

from pydantic import BaseSettings


class Settings(BaseSettings):
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql+asyncpg://pjsp_user:pjsp_password@localhost:5432/pjsp_db",
    )
    api_prefix: str = "/api"
    allowed_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://pjsp.local:5173",
        "http://api.pjsp.local:8000",
    ]


@lru_cache
def get_settings() -> Settings:
    return Settings()

