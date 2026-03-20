from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Database URL, e.g.:
    # postgresql+asyncpg://user:password@host:5432/pjsp_db
    # or mysql+pymysql://user:password@host:3306/pjsp_db
    database_url: str

    # CORS / frontend origins, comma-separated
    allowed_origins: str = "http://localhost:5173"

    # Auth
    secret_key: str = "change-me-in-production"
    access_token_expire_minutes: int = 60 * 24

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[arg-type]

