# app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.routes import auth
from app.api.v1.routes import sessions 


from app.core.config import settings
from app.api.v1.routes import auth  # diğer router'lar eklenecek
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

    # DB tablolarını ilk etapta buradan oluştur (ileride Alembic'e geçeriz)
    Base.metadata.create_all(bind=engine)

    # Router'lar
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(sessions.router, prefix="/api/v1")

    

    

    return app


app = create_app()
