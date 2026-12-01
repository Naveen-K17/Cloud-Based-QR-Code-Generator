from fastapi import APIRouter

from app.core.config import get_settings
from app.services.firebase_service import firebase_service


router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check():
    settings = get_settings()
    return {
        "status": "ok",
        "app_name": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "firebase_configured": firebase_service.is_configured,
        "firebase_detail": firebase_service.status_detail,
        "storage_bucket": settings.FIREBASE_STORAGE_BUCKET,
    }
