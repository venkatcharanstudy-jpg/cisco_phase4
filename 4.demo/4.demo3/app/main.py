import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import sessionmaker
import app.db.models
from app.db.database import Base, build_engine
from app.routes.devices import router
from app.routes.analytics import router as analytics_router

DEFAULT_DATABASE_URL = os.environ.get("NETPULSE_DATABASE_URL", "sqlite:///./netpulse.db")


def create_app(database_url: str = DEFAULT_DATABASE_URL) -> FastAPI:
    engine = build_engine(database_url)
    session_factory = sessionmaker(bind=engine, expire_on_commit=False)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        Base.metadata.create_all(bind=engine)
        yield
        engine.dispose()

    app = FastAPI(title="NetPulse", version="1.0.0", lifespan=lifespan)
    app.state.session_factory = session_factory
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(router)
    app.include_router(analytics_router)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return app


app = create_app()
