# app/db/session.py
from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base, Session

from app.core.config import settings

# Burada senin config'teki DATABASE_URL'i kullanıyoruz
# Default: sqlite:///./meeting_notes.db
DATABASE_URL = settings.DATABASE_URL

# SQLite için echo vs. istersen ayarlayabilirsin
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """
    Her request için bir veritabanı session'ı üretir 
    ve iş bitince düzgünce kapatır.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
