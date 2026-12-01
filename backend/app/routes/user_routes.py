from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import get_current_user
from app.models.qr_schemas import (
    AuthenticatedUser,
    UserProfileResponse,
    UserProfileUpdateRequest,
)
from app.services.firebase_service import (
    FirebaseNotConfiguredError,
    firebase_service,
)


router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/me", response_model=UserProfileResponse)
def get_my_profile(current_user: AuthenticatedUser = Depends(get_current_user)):
    """Fetch or initialize the authenticated user's Firestore profile."""
    try:
        data = firebase_service.ensure_user_profile(current_user)
        return UserProfileResponse(**data)
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.patch("/me", response_model=UserProfileResponse)
def update_my_profile(
    payload: UserProfileUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Update user display name in Firebase Authentication and Firestore."""
    try:
        data = firebase_service.update_user_profile(
            uid=current_user.uid,
            display_name=payload.display_name,
        )
        return UserProfileResponse(**data)
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update profile: {exc}",
        ) from exc
