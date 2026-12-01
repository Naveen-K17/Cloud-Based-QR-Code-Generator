import base64
import io
import re
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import quote

from PIL import Image, ImageDraw
import qrcode
from qrcode.constants import (
    ERROR_CORRECT_H,
    ERROR_CORRECT_L,
    ERROR_CORRECT_M,
    ERROR_CORRECT_Q,
)
from qrcode.image.svg import SvgPathImage

from app.models.qr_schemas import ErrorCorrectionLevel, QRType


ERROR_CORRECTION_MAP = {
    ErrorCorrectionLevel.L: ERROR_CORRECT_L,
    ErrorCorrectionLevel.M: ERROR_CORRECT_M,
    ErrorCorrectionLevel.Q: ERROR_CORRECT_Q,
    ErrorCorrectionLevel.H: ERROR_CORRECT_H,
}

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


def _hex_to_rgb(hex_color: str) -> Tuple[int, int, int]:
    hex_clean = hex_color.lstrip("#")
    return tuple(int(hex_clean[i : i + 2], 16) for i in (0, 2, 4))  # type: ignore[return-value]


def _relative_luminance(rgb: Tuple[int, int, int]) -> float:
    def channel(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = rgb
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)


def contrast_ratio(fg_hex: str, bg_hex: str) -> float:
    l1 = _relative_luminance(_hex_to_rgb(fg_hex))
    l2 = _relative_luminance(_hex_to_rgb(bg_hex))
    lighter, darker = max(l1, l2), min(l1, l2)
    return (lighter + 0.05) / (darker + 0.05)


def _escape_wifi_field(value: str) -> str:
    """Escape special characters in Wi-Fi QR payloads per ZXing specification."""
    for ch in ("\\", ";", ",", ":", '"'):
        value = value.replace(ch, f"\\{ch}")
    return value


def format_qr_content(qr_type: QRType, data: Dict[str, Any]) -> str:
    """Validate type-specific fields and format into a scannable QR payload string."""
    if qr_type == QRType.URL:
        url = str(data.get("url", "")).strip()
        if not url:
            raise ValueError("Website URL is required.")
        if url.lower().startswith(("javascript:", "data:", "vbscript:")):
            raise ValueError("Unsupported or unsafe URL scheme.")
        if not url.lower().startswith(("http://", "https://")):
            url = f"https://{url}"
        if "." not in url.split("//", 1)[1]:
            raise ValueError("Please enter a valid domain or URL (e.g. https://example.com).")
        return url

    if qr_type == QRType.TEXT:
        text = str(data.get("text", "")).strip()
        if not text:
            raise ValueError("Text content is required.")
        if len(text) > 2000:
            raise ValueError("Text content must be 2000 characters or fewer.")
        return text

    if qr_type == QRType.EMAIL:
        email = str(data.get("email", "")).strip()
        if not email or not EMAIL_RE.match(email):
            raise ValueError("Please enter a valid email address.")
        subject = str(data.get("subject", "")).strip()
        body = str(data.get("body", "")).strip()
        params = []
        if subject:
            params.append(f"subject={quote(subject)}")
        if body:
            params.append(f"body={quote(body)}")
        query = f"?{'&'.join(params)}" if params else ""
        return f"mailto:{email}{query}"

    if qr_type == QRType.PHONE:
        phone = str(data.get("phone", "")).strip()
        digits = re.sub(r"[^\d+]", "", phone)
        digit_count = len(re.sub(r"\D", "", digits))
        if digit_count < 6 or digit_count > 15:
            raise ValueError("Please enter a valid phone number (6 to 15 digits).")
        return f"tel:{digits}"

    if qr_type == QRType.WHATSAPP:
        phone = str(data.get("phone", "")).strip()
        digits_only = re.sub(r"\D", "", phone)
        if len(digits_only) < 7 or len(digits_only) > 15:
            raise ValueError(
                "Please enter a valid WhatsApp phone number including country code (7 to 15 digits)."
            )
        message = str(data.get("message", "")).strip()
        if message:
            return f"https://wa.me/{digits_only}?text={quote(message)}"
        return f"https://wa.me/{digits_only}"

    if qr_type == QRType.WIFI:
        ssid = str(data.get("ssid", "")).strip()
        if not ssid:
            raise ValueError("Wi-Fi network name (SSID) is required.")
        encryption = str(data.get("encryption", "WPA")).strip().upper()
        if encryption == "NONE":
            encryption = "nopass"
        elif encryption not in ("WPA", "WEP", "NOPASS"):
            raise ValueError("Wi-Fi encryption must be WPA, WEP, or nopass.")
        if encryption == "NOPASS":
            encryption = "nopass"
        password = str(data.get("password", ""))
        if encryption != "nopass" and not password:
            raise ValueError("Wi-Fi password is required unless encryption is None.")
        hidden = bool(data.get("hidden", False))
        hidden_str = "true" if hidden else "false"
        return (
            f"WIFI:T:{encryption};"
            f"S:{_escape_wifi_field(ssid)};"
            f"P:{_escape_wifi_field(password if encryption != 'nopass' else '')};"
            f"H:{hidden_str};;"
        )

    if qr_type == QRType.VCARD:
        first_name = str(data.get("first_name", "")).strip()
        last_name = str(data.get("last_name", "")).strip()
        if not first_name and not last_name:
            raise ValueError("First name or last name is required for a vCard.")
        full_name = f"{first_name} {last_name}".strip()
        organization = str(data.get("organization", "")).strip()
        job_title = str(data.get("title", "")).strip()
        phone = str(data.get("phone", "")).strip()
        email = str(data.get("email", "")).strip()
        website = str(data.get("website", "")).strip()
        address = str(data.get("address", "")).strip()

        if email and not EMAIL_RE.match(email):
            raise ValueError("vCard email address is invalid.")

        lines = [
            "BEGIN:VCARD",
            "VERSION:3.0",
            f"N:{last_name};{first_name};;;",
            f"FN:{full_name}",
        ]
        if organization:
            lines.append(f"ORG:{organization}")
        if job_title:
            lines.append(f"TITLE:{job_title}")
        if phone:
            lines.append(f"TEL;TYPE=CELL:{phone}")
        if email:
            lines.append(f"EMAIL:{email}")
        if website:
            if not website.lower().startswith(("http://", "https://")):
                website = f"https://{website}"
            lines.append(f"URL:{website}")
        if address:
            lines.append(f"ADR;TYPE=WORK:;;{address};;;;")
        lines.append("END:VCARD")
        return "\n".join(lines)

    if qr_type == QRType.LOCATION:
        try:
            lat = float(data.get("latitude"))
            lng = float(data.get("longitude"))
        except (TypeError, ValueError):
            raise ValueError("Valid numeric latitude and longitude are required.")
        if not (-90.0 <= lat <= 90.0):
            raise ValueError("Latitude must be between -90 and 90.")
        if not (-180.0 <= lng <= 180.0):
            raise ValueError("Longitude must be between -180 and 180.")
        label = str(data.get("label", "")).strip()
        if label:
            return f"geo:{lat:.6f},{lng:.6f}?q={lat:.6f},{lng:.6f}({quote(label)})"
        return f"geo:{lat:.6f},{lng:.6f}"

    raise ValueError(f"Unsupported QR type: {qr_type}")


def validate_colors(fg_color: str, bg_color: str) -> Tuple[str, str, List[str]]:
    fg = fg_color.strip().upper()
    bg = bg_color.strip().upper()
    if not HEX_COLOR_RE.match(fg) or not HEX_COLOR_RE.match(bg):
        raise ValueError("Colors must be valid 6-digit hex codes (e.g. #111827).")
    if fg == bg:
        raise ValueError("Foreground and background colors cannot be identical.")
    warnings: List[str] = []
    ratio = contrast_ratio(fg, bg)
    if ratio < 3.0:
        warnings.append(
            "Low color contrast between QR code and background may make mobile scanning harder."
        )
    if _relative_luminance(_hex_to_rgb(fg)) > _relative_luminance(_hex_to_rgb(bg)):
        warnings.append(
            "Dark foreground on a light background scans most reliably across all phone cameras."
        )
    return fg, bg, warnings


def _prepare_logo(logo_bytes: bytes, target_size: int, bg_hex: str) -> Image.Image:
    """Validate and prepare a centered logo badge sized safely within 22% of QR width."""
    try:
        with Image.open(io.BytesIO(logo_bytes)) as img:
            img.verify()
        logo = Image.open(io.BytesIO(logo_bytes)).convert("RGBA")
    except Exception as exc:
        raise ValueError("Uploaded logo is not a valid PNG, JPEG, or WebP image.") from exc

    max_logo_dim = max(32, int(target_size * 0.20))
    logo.thumbnail((max_logo_dim, max_logo_dim), Image.Resampling.LANCZOS)

    padding = max(6, int(max_logo_dim * 0.14))
    badge_w = logo.width + padding * 2
    badge_h = logo.height + padding * 2
    badge_size = max(badge_w, badge_h)
    radius = max(8, int(badge_size * 0.18))

    bg_rgb = _hex_to_rgb(bg_hex)
    badge = Image.new("RGBA", (badge_size, badge_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(badge)
    draw.rounded_rectangle(
        [(0, 0), (badge_size - 1, badge_size - 1)],
        radius=radius,
        fill=(*bg_rgb, 255),
    )

    paste_x = (badge_size - logo.width) // 2
    paste_y = (badge_size - logo.height) // 2
    badge.paste(logo, (paste_x, paste_y), logo)
    return badge


def _build_svg(
    qr: qrcode.QRCode,
    fg_color: str,
    bg_color: str,
    size: int,
    logo_bytes: Optional[bytes] = None,
) -> str:
    """Build a crisp, color-accurate SVG with optional embedded logo."""
    svg_factory = SvgPathImage
    img = qr.make_image(image_factory=svg_factory)
    raw_svg = img.to_string(encoding="unicode")

    # Apply explicit size, background rect, and foreground path color
    # qrcode SvgPathImage outputs <svg ... viewBox="0 0 W H" ...><path d="..." .../></svg>
    raw_svg = re.sub(r'width="[^"]+"', f'width="{size}px"', raw_svg, count=1)
    raw_svg = re.sub(r'height="[^"]+"', f'height="{size}px"', raw_svg, count=1)
    raw_svg = re.sub(r'fill:#000000', f'fill:{fg_color}', raw_svg)
    raw_svg = re.sub(r'fill="#000000"', f'fill="{fg_color}"', raw_svg)

    # Insert background rectangle right after opening <svg ...>
    bg_rect = f'<rect width="100%" height="100%" fill="{bg_color}"/>'
    raw_svg = re.sub(r"(<svg[^>]*>)", rf"\1{bg_rect}", raw_svg, count=1)

    if logo_bytes:
        # Embed prepared badge as centered PNG image inside SVG using viewBox coordinates
        vb_match = re.search(r'viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"', raw_svg)
        if vb_match:
            vb_w = float(vb_match.group(1))
            vb_h = float(vb_match.group(2))
            badge = _prepare_logo(logo_bytes, size, bg_color)
            buf = io.BytesIO()
            badge.save(buf, format="PNG")
            badge_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
            logo_vb_size = vb_w * 0.24
            x = (vb_w - logo_vb_size) / 2
            y = (vb_h - logo_vb_size) / 2
            image_tag = (
                f'<image x="{x:.2f}" y="{y:.2f}" '
                f'width="{logo_vb_size:.2f}" height="{logo_vb_size:.2f}" '
                f'href="data:image/png;base64,{badge_b64}"/>'
            )
            raw_svg = raw_svg.replace("</svg>", f"{image_tag}</svg>")

    return raw_svg


def generate_qr_assets(
    qr_type: QRType,
    raw_data: Dict[str, Any],
    fg_color: str = "#111827",
    bg_color: str = "#FFFFFF",
    size: int = 400,
    error_correction: ErrorCorrectionLevel = ErrorCorrectionLevel.M,
    logo_bytes: Optional[bytes] = None,
) -> Dict[str, Any]:
    """Generate PNG bytes, base64 PNG, and SVG string for the given QR configuration."""
    formatted_content = format_qr_content(qr_type, raw_data)
    fg, bg, warnings = validate_colors(fg_color, bg_color)

    effective_ec = error_correction
    if logo_bytes and error_correction != ErrorCorrectionLevel.H:
        effective_ec = ErrorCorrectionLevel.H
        warnings.append(
            "Error correction automatically set to High (H) so the QR code remains scannable with a center logo."
        )

    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECTION_MAP[effective_ec],
        box_size=10,
        border=4,
    )
    qr.add_data(formatted_content)
    qr.make(fit=True)

    pil_img = qr.make_image(fill_color=fg, back_color=bg).convert("RGBA")
    # Use NEAREST resampling to keep QR module boundaries sharp and crisp
    pil_img = pil_img.resize((size, size), Image.Resampling.NEAREST)

    if logo_bytes:
        badge = _prepare_logo(logo_bytes, size, bg)
        pos_x = (size - badge.width) // 2
        pos_y = (size - badge.height) // 2
        pil_img.paste(badge, (pos_x, pos_y), badge)

    png_buffer = io.BytesIO()
    pil_img.convert("RGB").save(png_buffer, format="PNG", optimize=True)
    png_bytes = png_buffer.getvalue()
    png_base64 = base64.b64encode(png_bytes).decode("ascii")

    svg_data = _build_svg(qr, fg, bg, size, logo_bytes=logo_bytes)

    return {
        "formatted_content": formatted_content,
        "png_bytes": png_bytes,
        "png_base64": png_base64,
        "svg_data": svg_data,
        "effective_error_correction": effective_ec,
        "fg_color": fg,
        "bg_color": bg,
        "size": size,
        "warnings": warnings,
    }
