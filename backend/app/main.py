# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.db.session import engine, Base

from app.api.v1.routes import (
    auth,
    sessions,
    transcripts,
    notes,
    translate,     # 🆕 buraya ekledik
)
from app.api import realtime


def create_app() -> FastAPI:
    app = FastAPI(title="Meeting Notes Assistant API")

    # CORS
    app.add_middleware(
      CORSMiddleware,
      allow_origins=[settings.FRONTEND_ORIGIN],
      allow_credentials=True,
      allow_methods=["*"],
      allow_headers=["*"],
    )

    # DB tabloları
    Base.metadata.create_all(bind=engine)

    # ✅ Prefix burada veriliyor: /api/v1
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(sessions.router, prefix="/api/v1")
    app.include_router(transcripts.router, prefix="/api/v1")
    app.include_router(notes.router, prefix="/api/v1")
    app.include_router(translate.router, prefix="/api/v1")  # 🆕 kritik satır
    app.include_router(realtime.router)  # WS için

    return app


app = create_app()
