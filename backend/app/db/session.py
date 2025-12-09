# app/db/session.py
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from app.core.config import settings


# SQLite mi kullanıyoruz?
is_sqlite = settings.DATABASE_URL.startswith("sqlite")

engine = create_engine(
    settings.DATABASE_URL,
    echo=False,
    connect_args={"check_same_thread": False} if is_sqlite else {},
)

class Base(DeclarativeBase):
    pass


SessionLocal = sessionmaker(
    bind=engine, autocommit=False, autoflush=False
)
