import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status

from app.core.config import get_settings
from app.core.security import get_current_user
from app.models.qr_schemas import (
    AuthenticatedUser,
    ErrorCorrectionLevel,
    QRCustomization,
    QRPreviewResponse,
    QRRecord,
    QRShareToggleRequest,
    QRStatsResponse,
    QRType,
    QRUpdateTitleRequest,
)
from app.services.firebase_service import (
    FirebaseNotConfiguredError,
    firebase_service,
)
from app.services.qr_service import generate_qr_assets


router = APIRouter(prefix="/api/qr", tags=["QR Codes"])

ALLOWED_LOGO_TYPES = {"image/png", "image/jpeg", "image/jpg", "image/webp"}


def _parse_raw_data(raw_data_str: str) -> Dict[str, Any]:
    try:
        parsed = json.loads(raw_data_str)
    except json.JSONDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="raw_data must be a valid JSON object.",
        ) from exc
    if not isinstance(parsed, dict):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="raw_data must be a JSON object.",
        )
    return parsed


async def _read_validated_logo(logo: Optional[UploadFile]) -> Optional[bytes]:
    if logo is None or not logo.filename:
        return None
    settings = get_settings()
    if logo.content_type not in ALLOWED_LOGO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Logo must be a PNG, JPEG, or WebP image.",
        )
    content = await logo.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded logo file is empty.",
        )
    if len(content) > settings.max_logo_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Logo file must be {settings.MAX_LOGO_SIZE_MB} MB or smaller.",
        )
    return content


def _validate_size(size: int) -> int:
    settings = get_settings()
    if size < settings.QR_MIN_SIZE or size > settings.QR_MAX_SIZE:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"QR size must be between {settings.QR_MIN_SIZE} and {settings.QR_MAX_SIZE} pixels.",
        )
    return size


@router.post("/preview", response_model=QRPreviewResponse)
async def preview_qr_code(
    qr_type: QRType = Form(...),
    raw_data: str = Form(...),
    fg_color: str = Form("#111827"),
    bg_color: str = Form("#FFFFFF"),
    size: int = Form(400),
    error_correction: ErrorCorrectionLevel = Form(ErrorCorrectionLevel.M),
    logo: Optional[UploadFile] = File(default=None),
):
    """Generate a real QR code PNG + SVG preview without persisting to cloud storage."""
    parsed_data = _parse_raw_data(raw_data)
    valid_size = _validate_size(size)
    logo_bytes = await _read_validated_logo(logo)

    try:
        assets = generate_qr_assets(
            qr_type=qr_type,
            raw_data=parsed_data,
            fg_color=fg_color,
            bg_color=bg_color,
            size=valid_size,
            error_correction=error_correction,
            logo_bytes=logo_bytes,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    return QRPreviewResponse(
        qr_type=qr_type,
        formatted_content=assets["formatted_content"],
        png_base64=assets["png_base64"],
        svg_data=assets["svg_data"],
        effective_error_correction=assets["effective_error_correction"],
        size=assets["size"],
        warnings=assets["warnings"],
    )


@router.post("/save", response_model=QRRecord, status_code=status.HTTP_201_CREATED)
async def save_qr_code(
    title: str = Form(...),
    qr_type: QRType = Form(...),
    raw_data: str = Form(...),
    fg_color: str = Form("#111827"),
    bg_color: str = Form("#FFFFFF"),
    size: int = Form(400),
    error_correction: ErrorCorrectionLevel = Form(ErrorCorrectionLevel.M),
    is_public: bool = Form(False),
    logo: Optional[UploadFile] = File(default=None),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """Generate a QR code, upload PNG & SVG to Firebase Storage, and persist metadata to Firestore."""
    cleaned_title = title.strip()
    if not cleaned_title or len(cleaned_title) > 120:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Title must be between 1 and 120 characters.",
        )

    parsed_data = _parse_raw_data(raw_data)
    valid_size = _validate_size(size)
    logo_bytes = await _read_validated_logo(logo)

    try:
        assets = generate_qr_assets(
            qr_type=qr_type,
            raw_data=parsed_data,
            fg_color=fg_color,
            bg_color=bg_color,
            size=valid_size,
            error_correction=error_correction,
            logo_bytes=logo_bytes,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    customization = QRCustomization(
        fg_color=assets["fg_color"],
        bg_color=assets["bg_color"],
        size=assets["size"],
        error_correction=assets["effective_error_correction"],
        has_logo=logo_bytes is not None,
    )

    try:
        record = firebase_service.save_qr_record(
            user=current_user,
            title=cleaned_title,
            qr_type=qr_type,
            raw_data=parsed_data,
            formatted_content=assets["formatted_content"],
            customization=customization,
            png_bytes=assets["png_bytes"],
            svg_bytes=assets["svg_data"].encode("utf-8"),
            is_public=is_public,
        )
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save QR code to cloud storage: {exc}",
        ) from exc

    return record


@router.get("/stats", response_model=QRStatsResponse)
def get_qr_stats(current_user: AuthenticatedUser = Depends(get_current_user)):
    """Return real Firestore-backed QR generation statistics for the authenticated user."""
    try:
        return firebase_service.get_dashboard_stats(current_user)
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("", response_model=List[QRRecord])
def list_qr_codes(
    qr_type: Optional[QRType] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=120),
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    """List all saved QR codes belonging to the authenticated user."""
    try:
        return firebase_service.list_user_qr_codes(
            uid=current_user.uid,
            qr_type=qr_type,
            search=search,
        )
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc


@router.get("/public/{qr_id}", response_model=QRRecord)
def get_public_qr_code(qr_id: str):
    """Fetch a QR code only if the owner enabled public link sharing."""
    try:
        record = firebase_service.get_qr_record(qr_id)
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    if record is None or not record.is_public:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shared QR code not found or link sharing is disabled.",
        )
    return record


def _get_owned_record(qr_id: str, uid: str) -> QRRecord:
    try:
        record = firebase_service.get_qr_record(qr_id)
    except FirebaseNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QR code not found.",
        )
    if record.user_id != uid:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this QR code.",
        )
    return record


@router.get("/{qr_id}", response_model=QRRecord)
def get_qr_code_detail(
    qr_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    return _get_owned_record(qr_id, current_user.uid)


@router.patch("/{qr_id}", response_model=QRRecord)
def update_qr_code_title(
    qr_id: str,
    payload: QRUpdateTitleRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    _get_owned_record(qr_id, current_user.uid)
    updated = firebase_service.update_qr_title(qr_id, payload.title)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QR code not found.",
        )
    return updated


@router.patch("/{qr_id}/share", response_model=QRRecord)
def toggle_qr_code_share(
    qr_id: str,
    payload: QRShareToggleRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    _get_owned_record(qr_id, current_user.uid)
    updated = firebase_service.update_qr_share(qr_id, payload.is_public)
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="QR code not found.",
        )
    return updated


@router.delete("/{qr_id}")
def delete_qr_code(
    qr_id: str,
    current_user: AuthenticatedUser = Depends(get_current_user),
):
    record = _get_owned_record(qr_id, current_user.uid)
    firebase_service.delete_qr_record(record)
    return {"deleted": True, "id": qr_id}
