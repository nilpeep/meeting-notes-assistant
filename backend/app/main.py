from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.routes import auth, sessions, transcripts, notes
from app.api import realtime

from app.core.config import settings
from app.db.session import engine, Base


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

    # DB tablolarını oluştur
    Base.metadata.create_all(bind=engine)

    # API v1 router'ları
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(sessions.router, prefix="/api/v1")
    app.include_router(transcripts.router, prefix="/api/v1")
    app.include_router(notes.router, prefix="/api/v1")

    # WebSocket realtime endpoint'leri
    app.include_router(realtime.router)

    return app


app = create_app()
