import io
from PIL import Image
import pytest

from app.models.qr_schemas import ErrorCorrectionLevel, QRType
from app.services.qr_service import format_qr_content, generate_qr_assets


def test_format_all_eight_qr_types():
    assert format_qr_content(QRType.URL, {"url": "example.com/docs"}) == "https://example.com/docs"
    assert format_qr_content(QRType.TEXT, {"text": "Hello Cloud QR"}) == "Hello Cloud QR"
    assert (
        format_qr_content(
            QRType.EMAIL,
            {"email": "faculty@college.edu", "subject": "Demo", "body": "Hi there"},
        )
        == "mailto:faculty@college.edu?subject=Demo&body=Hi%20there"
    )
    assert format_qr_content(QRType.PHONE, {"phone": "+1 (555) 123-4567"}) == "tel:+15551234567"
    assert (
        format_qr_content(
            QRType.WHATSAPP,
            {"phone": "+91 98765 43210", "message": "Hello!"},
        )
        == "https://wa.me/919876543210?text=Hello%21"
    )
    assert (
        format_qr_content(
            QRType.WIFI,
            {"ssid": "Campus;WiFi", "encryption": "WPA", "password": "pass:123", "hidden": True},
        )
        == r"WIFI:T:WPA;S:Campus\;WiFi;P:pass\:123;H:true;;"
    )
    vcard = format_qr_content(
        QRType.VCARD,
        {
            "first_name": "Ada",
            "last_name": "Lovelace",
            "organization": "Cloud Lab",
            "phone": "+1234567890",
            "email": "ada@cloudlab.org",
        },
    )
    assert "BEGIN:VCARD" in vcard
    assert "FN:Ada Lovelace" in vcard
    assert "END:VCARD" in vcard

    loc = format_qr_content(
        QRType.LOCATION,
        {"latitude": 12.971599, "longitude": 77.594566, "label": "Main Campus"},
    )
    assert loc.startswith("geo:12.971599,77.594566?q=12.971599,77.594566")


def test_format_validation_errors():
    with pytest.raises(ValueError):
        format_qr_content(QRType.URL, {"url": "javascript:alert(1)"})
    with pytest.raises(ValueError):
        format_qr_content(QRType.EMAIL, {"email": "not-an-email"})
    with pytest.raises(ValueError):
        format_qr_content(QRType.WIFI, {"ssid": "Lab", "encryption": "WPA", "password": ""})
    with pytest.raises(ValueError):
        format_qr_content(QRType.LOCATION, {"latitude": 120, "longitude": 77})


def test_generate_png_and_svg_with_logo():
    logo_buf = io.BytesIO()
    Image.new("RGBA", (64, 64), (79, 70, 229, 255)).save(logo_buf, format="PNG")

    result = generate_qr_assets(
        qr_type=QRType.URL,
        raw_data={"url": "https://cloudqr.example.com"},
        fg_color="#1E1B4B",
        bg_color="#FFFFFF",
        size=320,
        error_correction=ErrorCorrectionLevel.L,
        logo_bytes=logo_buf.getvalue(),
    )

    assert result["effective_error_correction"] == ErrorCorrectionLevel.H
    assert any("Error correction automatically set to High" in w for w in result["warnings"])

    img = Image.open(io.BytesIO(result["png_bytes"]))
    assert img.size == (320, 320)
    assert "<svg" in result["svg_data"]
    assert "#1E1B4B" in result["svg_data"]
    assert 'fill="#FFFFFF"' in result["svg_data"]
    assert "data:image/png;base64," in result["svg_data"]
