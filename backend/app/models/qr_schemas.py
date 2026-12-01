from datetime import datetime
from enum import Enum
import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


class QRType(str, Enum):
    URL = "url"
    TEXT = "text"
    EMAIL = "email"
    PHONE = "phone"
    WHATSAPP = "whatsapp"
    WIFI = "wifi"
    VCARD = "vcard"
    LOCATION = "location"


class ErrorCorrectionLevel(str, Enum):
    L = "L"
    M = "M"
    Q = "Q"
    H = "H"


class QRCustomization(BaseModel):
    fg_color: str = Field(default="#111827", description="Hex foreground color")
    bg_color: str = Field(default="#FFFFFF", description="Hex background color")
    size: int = Field(default=400, ge=150, le=1024, description="Image size in px")
    error_correction: ErrorCorrectionLevel = Field(
        default=ErrorCorrectionLevel.M,
        description="QR error correction level (L, M, Q, H)",
    )
    has_logo: bool = Field(default=False, description="Whether a center logo was applied")

    @field_validator("fg_color", "bg_color")
    @classmethod
    def validate_hex_color(cls, value: str) -> str:
        val = value.strip()
        if not HEX_COLOR_RE.match(val):
            raise ValueError("Color must be a valid 6-digit hex code like #1E293B")
        return val.upper()


class QRPreviewResponse(BaseModel):
    qr_type: QRType
    formatted_content: str
    png_base64: str
    svg_data: str
    effective_error_correction: ErrorCorrectionLevel
    size: int
    warnings: List[str] = Field(default_factory=list)


class QRRecord(BaseModel):
    id: str
    user_id: str
    title: str
    qr_type: QRType
    raw_data: Dict[str, Any]
    formatted_content: str
    customization: QRCustomization
    image_url: str
    svg_url: Optional[str] = None
    storage_path: str
    svg_storage_path: Optional[str] = None
    is_public: bool = False
    created_at: datetime
    updated_at: datetime


class QRUpdateTitleRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)

    @field_validator("title")
    @classmethod
    def strip_title(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Title cannot be empty")
        return cleaned


class QRShareToggleRequest(BaseModel):
    is_public: bool


class QRStatsResponse(BaseModel):
    total_generated: int
    total_saved: int
    by_type: Dict[str, int]
    recent_activity: List[Dict[str, Any]]
    recent_qr_codes: List[QRRecord]


class UserProfileResponse(BaseModel):
    uid: str
    email: Optional[str] = None
    display_name: Optional[str] = None
    photo_url: Optional[str] = None
    provider: Optional[str] = None
    total_qr_generated: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class UserProfileUpdateRequest(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=80)

    @field_validator("display_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Display name cannot be empty")
        return cleaned


class AuthenticatedUser(BaseModel):
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None
    picture: Optional[str] = None
    sign_in_provider: Optional[str] = None
