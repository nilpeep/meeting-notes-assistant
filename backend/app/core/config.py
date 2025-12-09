# app/core/config.py
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Varsayılan olarak SQLite kullanalım
    DATABASE_URL: str = "sqlite:///./meeting_notes.db"

    JWT_SECRET_KEY: str = "CHANGE_THIS_SECRET"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    FRONTEND_ORIGIN: str = "http://localhost:5173"

    class Config:
        env_file = ".env"


settings = Settings()
