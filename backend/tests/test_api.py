from datetime import datetime, timezone
import json
from unittest.mock import MagicMock

from fastapi.testclient import TestClient
import pytest

from app.core.security import get_current_user
from app.main import app
from app.models.qr_schemas import (
    AuthenticatedUser,
    ErrorCorrectionLevel,
    QRCustomization,
    QRRecord,
    QRType,
)
from app.services import firebase_service as fb_module


client = TestClient(app)


def _sample_record(user_id: str = "user-123", is_public: bool = False) -> QRRecord:
    now = datetime.now(timezone.utc)
    return QRRecord(
        id="qr-abc-1",
        user_id=user_id,
        title="Department Portal",
        qr_type=QRType.URL,
        raw_data={"url": "https://college.edu"},
        formatted_content="https://college.edu",
        customization=QRCustomization(
            fg_color="#1E1B4B",
            bg_color="#FFFFFF",
            size=400,
            error_correction=ErrorCorrectionLevel.M,
            has_logo=False,
        ),
        image_url="https://firebasestorage.googleapis.com/v0/b/demo/o/qr.png?alt=media&token=1",
        svg_url="https://firebasestorage.googleapis.com/v0/b/demo/o/qr.svg?alt=media&token=2",
        storage_path=f"qr_codes/{user_id}/qr-abc-1.png",
        svg_storage_path=f"qr_codes/{user_id}/qr-abc-1.svg",
        is_public=is_public,
        created_at=now,
        updated_at=now,
    )


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "firebase_configured" in body


def test_preview_qr_endpoint():
    res = client.post(
        "/api/qr/preview",
        data={
            "qr_type": "url",
            "raw_data": json.dumps({"url": "https://github.com"}),
            "fg_color": "#2563EB",
            "bg_color": "#FFFFFF",
            "size": "300",
            "error_correction": "M",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["formatted_content"] == "https://github.com"
    assert len(data["png_base64"]) > 100
    assert "<svg" in data["svg_data"]


def test_preview_rejects_bad_logo_type():
    res = client.post(
        "/api/qr/preview",
        data={
            "qr_type": "text",
            "raw_data": json.dumps({"text": "Test"}),
        },
        files={"logo": ("evil.txt", b"not an image", "text/plain")},
    )
    assert res.status_code == 400


def test_protected_endpoints_require_auth():
    assert client.get("/api/qr").status_code == 401
    assert client.get("/api/qr/stats").status_code == 401
    assert client.get("/api/users/me").status_code == 401


def test_cloud_crud_and_ownership_enforcement(monkeypatch):
    user = AuthenticatedUser(uid="user-123", email="student@college.edu", name="Student")
    app.dependency_overrides[get_current_user] = lambda: user

    try:
        record = _sample_record(user_id="user-123", is_public=False)
        other_record = _sample_record(user_id="other-user", is_public=False)

        mock_fb = MagicMock()
        mock_fb.save_qr_record.return_value = record
        mock_fb.list_user_qr_codes.return_value = [record]
        mock_fb.get_dashboard_stats.return_value = {
            "total_generated": 1,
            "total_saved": 1,
            "by_type": {t.value: (1 if t == QRType.URL else 0) for t in QRType},
            "recent_activity": [{"date": "2026-12-01", "count": 1}],
            "recent_qr_codes": [record],
        }
        monkeypatch.setattr(fb_module, "firebase_service", mock_fb)
        monkeypatch.setattr("app.routes.qr_routes.firebase_service", mock_fb)
        monkeypatch.setattr("app.routes.user_routes.firebase_service", mock_fb)

        # Save QR
        save_res = client.post(
            "/api/qr/save",
            data={
                "title": "Department Portal",
                "qr_type": "url",
                "raw_data": json.dumps({"url": "https://college.edu"}),
                "fg_color": "#1E1B4B",
                "bg_color": "#FFFFFF",
                "size": "400",
                "error_correction": "M",
            },
        )
        assert save_res.status_code == 201
        assert save_res.json()["id"] == "qr-abc-1"

        # List QRs
        list_res = client.get("/api/qr")
        assert list_res.status_code == 200
        assert len(list_res.json()) == 1

        # Dashboard stats
        stats_res = client.get("/api/qr/stats")
        assert stats_res.status_code == 200
        assert stats_res.json()["total_saved"] == 1

        # Ownership check: another user's QR returns 403
        mock_fb.get_qr_record.return_value = other_record
        forbidden_res = client.get("/api/qr/qr-abc-1")
        assert forbidden_res.status_code == 403

        # Private QR public endpoint returns 404
        assert client.get("/api/qr/public/qr-abc-1").status_code == 404

        # Toggle share & public access
        shared_record = _sample_record(user_id="user-123", is_public=True)
        mock_fb.get_qr_record.return_value = record
        mock_fb.update_qr_share.return_value = shared_record
        share_res = client.patch("/api/qr/qr-abc-1/share", json={"is_public": True})
        assert share_res.status_code == 200
        assert share_res.json()["is_public"] is True

        mock_fb.get_qr_record.return_value = shared_record
        pub_res = client.get("/api/qr/public/qr-abc-1")
        assert pub_res.status_code == 200

        # Delete QR
        del_res = client.delete("/api/qr/qr-abc-1")
        assert del_res.status_code == 200
        assert del_res.json()["deleted"] is True
    finally:
        app.dependency_overrides.clear()
