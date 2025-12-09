# app/core/config.py
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Varsayılan olarak SQLite kullanalım
    DATABASE_URL: str = "sqlite:///./meeting_notes.db"

    JWT_SECRET_KEY: str = "CHANGE_THIS_SECRET"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    FRONTEND_ORIGIN: str = "http://localhost:5173"

    AUDIO_UPLOAD_DIR: str = "uploaded_audio"
    OPENAI_API_KEY: str | None = None
    OPENAI_TRANSCRIPTION_MODEL: str = "gpt-4o-mini-transcribe"
    OPENAI_DIARIZATION_MODEL: str = "gpt-4o-transcribe-diarize"
    OPENAI_TRANSLATION_MODEL: str = "gpt-4o-mini"
    class Config:
        env_file = ".env"


settings = Settings()
