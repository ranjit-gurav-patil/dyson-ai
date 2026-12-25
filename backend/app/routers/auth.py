from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials

from app.config import get_settings
from app.database import get_db, utcnow_iso
from app.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
)
from app.security import (
    bearer_scheme,
    create_access_token,
    generate_reset_token,
    get_client_ip,
    get_current_user,
    hash_password,
    hash_token,
    rate_limiter,
    serialize_user,
    verify_password,
)
from app.services.email_service import send_password_reset_email

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _seed_welcome_notifications(db: Any, user_id: str, full_name: str) -> None:
    first = full_name.split(" ")[0]
    db["notifications"].insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "title": f"Welcome to MindBloom, {first} 🌿",
            "body": "Start gently: check in with your mood today or say hello to your AI companion.",
            "category": "welcome",
            "read": False,
            "created_at": utcnow_iso(),
        }
    )
    db["reminders"].insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "title": "Evening mood check-in",
            "category": "mood_checkin",
            "time": "21:00",
            "days": ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
            "enabled": True,
            "created_at": utcnow_iso(),
        }
    )


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, request: Request) -> Dict[str, Any]:
    settings = get_settings()
    rate_limiter.check(f"auth:reg:{get_client_ip(request)}", settings.AUTH_RATE_LIMIT_PER_MINUTE)

    db = get_db()
    email = payload.email.lower().strip()
    if db["users"].find_one({"email": email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please sign in instead.",
        )

    user_id = str(uuid.uuid4())
    now = utcnow_iso()
    user_doc = {
        "id": user_id,
        "full_name": payload.full_name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "preferred_language": payload.preferred_language,
        "timezone": "Asia/Kolkata",
        "bio": "",
        "onboarding_completed": False,
        "consent_terms": True,
        "consent_wellness_data": payload.consent_wellness_data,
        "consent_ai_memory": payload.consent_ai_memory,
        "consent_updated_at": now,
        "emergency_contact_name": "",
        "emergency_contact_phone": "",
        "created_at": now,
        "updated_at": now,
    }
    db["users"].insert_one(user_doc)
    _seed_welcome_notifications(db, user_id, user_doc["full_name"])

    token = create_access_token(user_id, email, "user")
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user_doc)}


@router.post("/login")
def login(payload: LoginRequest, request: Request) -> Dict[str, Any]:
    settings = get_settings()
    rate_limiter.check(f"auth:login:{get_client_ip(request)}", settings.AUTH_RATE_LIMIT_PER_MINUTE)

    db = get_db()
    email = payload.email.lower().strip()
    user = db["users"].find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password.",
        )

    token = create_access_token(user["id"], user["email"], user.get("role", "user"))
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    if credentials and credentials.credentials:
        db = get_db()
        db["revoked_tokens"].insert_one(
            {
                "token_hash": hash_token(credentials.credentials),
                "user_id": user["id"],
                "revoked_at": utcnow_iso(),
            }
        )
    return {"message": "Signed out safely."}


@router.get("/me")
def get_me(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    return {"user": serialize_user(user)}


@router.patch("/me")
def update_profile(
    payload: ProfileUpdateRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    updates: Dict[str, Any] = {}
    for field in (
        "full_name",
        "preferred_language",
        "timezone",
        "bio",
        "consent_wellness_data",
        "consent_ai_memory",
        "emergency_contact_name",
        "emergency_contact_phone",
    ):
        val = getattr(payload, field)
        if val is not None:
            updates[field] = val.strip() if isinstance(val, str) else val

    if "consent_wellness_data" in updates or "consent_ai_memory" in updates:
        updates["consent_updated_at"] = utcnow_iso()

    if updates:
        updates["updated_at"] = utcnow_iso()
        db["users"].update_one({"id": user["id"]}, {"$set": updates})

    updated = db["users"].find_one({"id": user["id"]}) or user
    return {"user": serialize_user(updated), "message": "Profile updated."}


@router.delete("/me")
def delete_account(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    """Allow users to permanently delete their account and sensitive wellness data."""
    db = get_db()
    uid = user["id"]
    for col_name in (
        "mood_entries",
        "conversations",
        "messages",
        "memories",
        "habits",
        "program_enrollments",
        "activity_logs",
        "gratitude_entries",
        "device_connections",
        "health_metrics",
        "mentor_requests",
        "notifications",
        "reminders",
        "onboarding_profiles",
    ):
        db[col_name].delete_many({"user_id": uid})
    db["users"].delete_one({"id": uid})
    return {"message": "Your account and all wellness data have been permanently deleted."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request) -> Dict[str, Any]:
    settings = get_settings()
    rate_limiter.check(f"auth:forgot:{get_client_ip(request)}", 10)

    db = get_db()
    email = payload.email.lower().strip()
    user = db["users"].find_one({"email": email})

    dev_token = None
    if user:
        raw_token = generate_reset_token()
        expires_at = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()
        db["password_resets"].insert_one(
            {
                "id": str(uuid.uuid4()),
                "user_id": user["id"],
                "email": email,
                "token_hash": hash_token(raw_token),
                "expires_at": expires_at,
                "used": False,
                "created_at": utcnow_iso(),
            }
        )
        reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/forgot-password?token={raw_token}"
        email_sent = send_password_reset_email(email, reset_url)
        if not email_sent and settings.ENVIRONMENT != "production":
            dev_token = raw_token

    response: Dict[str, Any] = {
        "message": "If an account exists for that email, a password reset link has been prepared."
    }
    if dev_token:
        response["dev_reset_token"] = dev_token
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, request: Request) -> Dict[str, Any]:
    rate_limiter.check(f"auth:reset:{get_client_ip(request)}", 10)
    db = get_db()
    token_hash = hash_token(payload.token.strip())
    record = db["password_resets"].find_one({"token_hash": token_hash, "used": False})
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or already used password reset link.",
        )

    expires_at = datetime.fromisoformat(record["expires_at"])
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link has expired. Please request a new one.",
        )

    db["users"].update_one(
        {"id": record["user_id"]},
        {"$set": {"password_hash": hash_password(payload.new_password), "updated_at": utcnow_iso()}},
    )
    db["password_resets"].update_one({"id": record["id"]}, {"$set": {"used": True}})
    return {"message": "Your password has been updated. You can sign in now."}
