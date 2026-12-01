from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.routes.health import router as health_router
from app.routes.qr_routes import router as qr_router
from app.routes.user_routes import router as user_router
from app.services.firebase_service import firebase_service


@asynccontextmanager
async def lifespan(_: FastAPI):
    firebase_service.initialize()
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.APP_NAME,
        description="Cloud-native REST API for generating, customizing, and managing QR codes with Firebase.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(qr_router)
    app.include_router(user_router)

    @app.get("/", tags=["Root"])
    def root():
        return {
            "service": settings.APP_NAME,
            "docs": "/docs",
            "health": "/api/health",
        }

    return app


app = create_app()
