from __future__ import annotations

import uuid
from typing import Any, Dict

from fastapi import APIRouter, Depends

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import OnboardingRequest
from app.security import get_current_user, serialize_user

router = APIRouter(prefix="/api/onboarding", tags=["Onboarding"])


@router.get("")
def get_onboarding(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    profile = db["onboarding_profiles"].find_one({"user_id": user["id"]})
    return {"profile": clean_doc(profile), "completed": bool(user.get("onboarding_completed"))}


@router.post("")
def save_onboarding(
    payload: OnboardingRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    uid = user["id"]
    now = utcnow_iso()

    profile_doc = {
        "user_id": uid,
        "primary_goals": payload.primary_goals,
        "current_challenges": payload.current_challenges,
        "stress_level": payload.stress_level,
        "sleep_hours_avg": payload.sleep_hours_avg,
        "preferred_language": payload.preferred_language,
        "check_in_time": payload.check_in_time,
        "support_style": payload.support_style,
        "daily_minutes_available": payload.daily_minutes_available,
        "updated_at": now,
    }

    existing = db["onboarding_profiles"].find_one({"user_id": uid})
    if existing:
        db["onboarding_profiles"].update_one({"user_id": uid}, {"$set": profile_doc})
    else:
        profile_doc["id"] = str(uuid.uuid4())
        profile_doc["created_at"] = now
        db["onboarding_profiles"].insert_one(profile_doc)

    db["users"].update_one(
        {"id": uid},
        {
            "$set": {
                "onboarding_completed": True,
                "preferred_language": payload.preferred_language,
                "consent_wellness_data": payload.consent_wellness_data,
                "consent_ai_memory": payload.consent_ai_memory,
                "consent_updated_at": now,
                "updated_at": now,
            }
        },
    )

    # Seed one starter approved memory only if user consented
    if payload.consent_ai_memory and db["memories"].count_documents({"user_id": uid}) == 0:
        goal_text = ", ".join(payload.primary_goals[:3])
        db["memories"].insert_one(
            {
                "id": str(uuid.uuid4()),
                "user_id": uid,
                "content": f"Primary wellness goals: {goal_text}. Prefers a {payload.support_style} support style.",
                "category": "goal",
                "approved": True,
                "source": "onboarding",
                "created_at": now,
            }
        )

    # Seed starter gentle habits if user has none yet
    if db["habits"].count_documents({"user_id": uid}) == 0:
        starters = [
            ("2-minute calm breathing", "mindfulness"),
            ("Write one gratitude note", "gratitude"),
            ("15-minute screen-free wind-down", "sleep"),
        ]
        for title, category in starters:
            db["habits"].insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "user_id": uid,
                    "title": title,
                    "category": category,
                    "target_frequency": "daily",
                    "reminder_time": payload.check_in_time,
                    "notes": "Created from your onboarding profile",
                    "completed_dates": [],
                    "created_at": now,
                }
            )

    updated_user = db["users"].find_one({"id": uid}) or user
    return {
        "profile": clean_doc(profile_doc),
        "user": serialize_user(updated_user),
        "message": "Your personal wellness profile is ready.",
    }
