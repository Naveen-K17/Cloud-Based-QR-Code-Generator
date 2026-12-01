from datetime import datetime, timedelta, timezone
import glob
import json
import os
from typing import Any, Dict, List, Optional
from urllib.parse import quote
import uuid

import firebase_admin
from firebase_admin import auth, credentials, firestore, storage
from google.cloud.firestore_v1 import FieldFilter

from app.core.config import get_settings
from app.models.qr_schemas import AuthenticatedUser, QRCustomization, QRRecord, QRType


class FirebaseNotConfiguredError(RuntimeError):
    """Raised when Firebase Admin SDK credentials or storage bucket are missing."""


class FirebaseService:
    """Manages Firebase Admin SDK initialization, Auth, Firestore, and Cloud Storage."""

    def __init__(self) -> None:
        self._app: Optional[firebase_admin.App] = None
        self._init_error: Optional[str] = None
        self._initialized = False

    def initialize(self) -> None:
        if self._app is not None and self._init_error is None:
            return
        self._initialized = True
        get_settings.cache_clear()
        settings = get_settings()

        if firebase_admin._apps:
            self._app = firebase_admin.get_app()
            self._init_error = None
            return

        cred_obj = None
        if settings.FIREBASE_CREDENTIALS_JSON:
            try:
                cred_dict = json.loads(settings.FIREBASE_CREDENTIALS_JSON)
                cred_obj = credentials.Certificate(cred_dict)
            except Exception as exc:
                self._init_error = f"Invalid FIREBASE_CREDENTIALS_JSON: {exc}"
                return
        else:
            candidate_paths: List[str] = []
            if settings.FIREBASE_CREDENTIALS_PATH:
                candidate_paths.append(settings.FIREBASE_CREDENTIALS_PATH)
            candidate_paths.extend(sorted(glob.glob("*firebase-adminsdk*.json")))
            candidate_paths.append("./serviceAccountKey.json")

            resolved_path = next(
                (p for p in candidate_paths if p and os.path.exists(p)),
                None,
            )
            if resolved_path:
                try:
                    cred_obj = credentials.Certificate(resolved_path)
                except Exception as exc:
                    self._init_error = f"Invalid Firebase service account file: {exc}"
                    return
            else:
                self._init_error = (
                    "Download your Firebase Service Account JSON from Firebase Console "
                    "(Project Settings -> Service Accounts -> Generate new private key) "
                    "and save it inside the backend/ folder as serviceAccountKey.json."
                )
                return

        if not settings.FIREBASE_STORAGE_BUCKET or "your-project-id" in settings.FIREBASE_STORAGE_BUCKET:
            self._init_error = (
                "FIREBASE_STORAGE_BUCKET is not configured in backend/.env."
            )
            return

        try:
            self._app = firebase_admin.initialize_app(
                cred_obj,
                {"storageBucket": settings.FIREBASE_STORAGE_BUCKET},
            )
            self._init_error = None
        except Exception as exc:
            self._init_error = f"Failed to initialize Firebase Admin SDK: {exc}"

    @property
    def is_configured(self) -> bool:
        if self._app is None:
            self.initialize()
        return self._app is not None and self._init_error is None

    @property
    def status_detail(self) -> Optional[str]:
        if self._app is None:
            self.initialize()
        return self._init_error

    def _require_configured(self) -> None:
        if not self.is_configured:
            raise FirebaseNotConfiguredError(
                self._init_error
                or "Firebase Admin SDK is not configured. Check backend/.env."
            )

    @property
    def db(self):
        self._require_configured()
        return firestore.client(app=self._app)

    @property
    def bucket(self):
        self._require_configured()
        return storage.bucket(app=self._app)

    def verify_id_token(self, id_token: str) -> AuthenticatedUser:
        self._require_configured()
        decoded = auth.verify_id_token(id_token, app=self._app)
        firebase_meta = decoded.get("firebase", {})
        return AuthenticatedUser(
            uid=decoded["uid"],
            email=decoded.get("email"),
            name=decoded.get("name"),
            picture=decoded.get("picture"),
            sign_in_provider=firebase_meta.get("sign_in_provider"),
        )

    def ensure_user_profile(self, user: AuthenticatedUser) -> Dict[str, Any]:
        user_ref = self.db.collection("users").document(user.uid)
        snap = user_ref.get()
        now = datetime.now(timezone.utc)

        if snap.exists:
            data = snap.to_dict() or {}
            updates: Dict[str, Any] = {"updated_at": now}
            if user.email and data.get("email") != user.email:
                updates["email"] = user.email
            if user.name and not data.get("display_name"):
                updates["display_name"] = user.name
            if user.picture and not data.get("photo_url"):
                updates["photo_url"] = user.picture
            user_ref.update(updates)
            data.update(updates)
            return data

        new_profile = {
            "uid": user.uid,
            "email": user.email,
            "display_name": user.name or (user.email.split("@")[0] if user.email else "User"),
            "photo_url": user.picture,
            "provider": user.sign_in_provider or "password",
            "total_qr_generated": 0,
            "created_at": now,
            "updated_at": now,
        }
        user_ref.set(new_profile)
        return new_profile

    def update_user_profile(self, uid: str, display_name: str) -> Dict[str, Any]:
        self._require_configured()
        now = datetime.now(timezone.utc)
        auth.update_user(uid, display_name=display_name, app=self._app)
        user_ref = self.db.collection("users").document(uid)
        snap = user_ref.get()
        if snap.exists:
            user_ref.update({"display_name": display_name, "updated_at": now})
        else:
            auth_user = auth.get_user(uid, app=self._app)
            user_ref.set(
                {
                    "uid": uid,
                    "email": auth_user.email,
                    "display_name": display_name,
                    "photo_url": auth_user.photo_url,
                    "provider": "password",
                    "total_qr_generated": 0,
                    "created_at": now,
                    "updated_at": now,
                }
            )
        return user_ref.get().to_dict() or {}

    def _upload_bytes(
        self,
        storage_path: str,
        payload: bytes,
        content_type: str,
    ) -> str:
        blob = self.bucket.blob(storage_path)
        token = str(uuid.uuid4())
        blob.metadata = {"firebaseStorageDownloadTokens": token}
        blob.upload_from_string(payload, content_type=content_type)
        encoded_path = quote(storage_path, safe="")
        return (
            f"https://firebasestorage.googleapis.com/v0/b/{self.bucket.name}"
            f"/o/{encoded_path}?alt=media&token={token}"
        )

    def _delete_blob_if_exists(self, storage_path: Optional[str]) -> None:
        if not storage_path:
            return
        try:
            blob = self.bucket.blob(storage_path)
            if blob.exists():
                blob.delete()
        except Exception:
            # Non-fatal if storage object was already removed
            pass

    def save_qr_record(
        self,
        user: AuthenticatedUser,
        title: str,
        qr_type: QRType,
        raw_data: Dict[str, Any],
        formatted_content: str,
        customization: QRCustomization,
        png_bytes: bytes,
        svg_bytes: bytes,
        is_public: bool = False,
    ) -> QRRecord:
        self.ensure_user_profile(user)
        qr_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)

        png_path = f"qr_codes/{user.uid}/{qr_id}.png"
        svg_path = f"qr_codes/{user.uid}/{qr_id}.svg"

        image_url = self._upload_bytes(png_path, png_bytes, "image/png")
        svg_url = self._upload_bytes(svg_path, svg_bytes, "image/svg+xml")

        doc_data = {
            "id": qr_id,
            "user_id": user.uid,
            "title": title,
            "qr_type": qr_type.value,
            "raw_data": raw_data,
            "formatted_content": formatted_content,
            "customization": customization.model_dump(mode="json"),
            "image_url": image_url,
            "svg_url": svg_url,
            "storage_path": png_path,
            "svg_storage_path": svg_path,
            "is_public": is_public,
            "created_at": now,
            "updated_at": now,
        }

        self.db.collection("qr_codes").document(qr_id).set(doc_data)
        self.db.collection("users").document(user.uid).set(
            {
                "total_qr_generated": firestore.Increment(1),
                "updated_at": now,
            },
            merge=True,
        )

        return QRRecord(**doc_data)

    def list_user_qr_codes(
        self,
        uid: str,
        qr_type: Optional[QRType] = None,
        search: Optional[str] = None,
    ) -> List[QRRecord]:
        query = self.db.collection("qr_codes").where(
            filter=FieldFilter("user_id", "==", uid)
        )
        docs = query.stream()
        records: List[QRRecord] = []

        search_lower = search.strip().lower() if search else None
        for doc in docs:
            data = doc.to_dict()
            if not data:
                continue
            if qr_type and data.get("qr_type") != qr_type.value:
                continue
            if search_lower:
                haystack = " ".join(
                    [
                        str(data.get("title", "")),
                        str(data.get("formatted_content", "")),
                        str(data.get("qr_type", "")),
                    ]
                ).lower()
                if search_lower not in haystack:
                    continue
            records.append(QRRecord(**data))

        records.sort(key=lambda item: item.created_at, reverse=True)
        return records

    def get_qr_record(self, qr_id: str) -> Optional[QRRecord]:
        snap = self.db.collection("qr_codes").document(qr_id).get()
        if not snap.exists:
            return None
        data = snap.to_dict()
        return QRRecord(**data) if data else None

    def update_qr_title(self, qr_id: str, title: str) -> Optional[QRRecord]:
        ref = self.db.collection("qr_codes").document(qr_id)
        now = datetime.now(timezone.utc)
        ref.update({"title": title, "updated_at": now})
        snap = ref.get()
        data = snap.to_dict()
        return QRRecord(**data) if data else None

    def update_qr_share(self, qr_id: str, is_public: bool) -> Optional[QRRecord]:
        ref = self.db.collection("qr_codes").document(qr_id)
        now = datetime.now(timezone.utc)
        ref.update({"is_public": is_public, "updated_at": now})
        snap = ref.get()
        data = snap.to_dict()
        return QRRecord(**data) if data else None

    def delete_qr_record(self, record: QRRecord) -> None:
        self._delete_blob_if_exists(record.storage_path)
        self._delete_blob_if_exists(record.svg_storage_path)
        self.db.collection("qr_codes").document(record.id).delete()

    def get_dashboard_stats(self, user: AuthenticatedUser) -> Dict[str, Any]:
        profile = self.ensure_user_profile(user)
        records = self.list_user_qr_codes(user.uid)

        by_type: Dict[str, int] = {t.value: 0 for t in QRType}
        for rec in records:
            by_type[rec.qr_type.value] = by_type.get(rec.qr_type.value, 0) + 1

        today = datetime.now(timezone.utc).date()
        day_counts: Dict[str, int] = {}
        for offset in range(6, -1, -1):
            day = (today - timedelta(days=offset)).isoformat()
            day_counts[day] = 0

        for rec in records:
            created = rec.created_at
            if created.tzinfo is None:
                created = created.replace(tzinfo=timezone.utc)
            day_key = created.astimezone(timezone.utc).date().isoformat()
            if day_key in day_counts:
                day_counts[day_key] += 1

        recent_activity = [
            {"date": date_str, "count": count}
            for date_str, count in day_counts.items()
        ]

        total_saved = len(records)
        total_generated = max(int(profile.get("total_qr_generated", 0)), total_saved)

        return {
            "total_generated": total_generated,
            "total_saved": total_saved,
            "by_type": by_type,
            "recent_activity": recent_activity,
            "recent_qr_codes": records[:5],
        }


firebase_service = FirebaseService()
