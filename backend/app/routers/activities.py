from __future__ import annotations

import uuid
from typing import Any, Dict

from fastapi import APIRouter, Depends, status

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import GameScoreRequest, GratitudeEntryRequest
from app.security import get_current_user

router = APIRouter(prefix="/api/activities", tags=["Games & Activities"])


@router.get("/history")
def get_activity_history(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    logs = list(
        db["activity_logs"].find({"user_id": user["id"]}).sort("created_at", -1).limit(40)
    )
    gratitude = list(
        db["gratitude_entries"].find({"user_id": user["id"]}).sort("created_at", -1).limit(30)
    )

    total_minutes = round(sum(int(l.get("duration_seconds", 0)) for l in logs) / 60)
    best_scores: Dict[str, int] = {}
    for l in logs:
        gt = l.get("game_type", "")
        sc = int(l.get("score", 0))
        if sc > best_scores.get(gt, 0):
            best_scores[gt] = sc

    return {
        "logs": [clean_doc(l) for l in logs],
        "gratitude_entries": [clean_doc(g) for g in gratitude],
        "stats": {
            "total_sessions": len(logs),
            "total_mindful_minutes": total_minutes,
            "best_scores": best_scores,
            "gratitude_notes": len(gratitude),
        },
    }


@router.post("/log", status_code=status.HTTP_201_CREATED)
def log_activity(
    payload: GameScoreRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "game_type": payload.game_type,
        "score": payload.score,
        "duration_seconds": payload.duration_seconds,
        "completed": payload.completed,
        "notes": payload.notes.strip(),
        "created_at": utcnow_iso(),
    }
    db["activity_logs"].insert_one(doc)
    return {"log": clean_doc(doc)}


@router.post("/gratitude", status_code=status.HTTP_201_CREATED)
def add_gratitude(
    payload: GratitudeEntryRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    cleaned_items = [item.strip() for item in payload.items if item.strip()]
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "items": cleaned_items,
        "mood_after": payload.mood_after,
        "created_at": utcnow_iso(),
    }
    db["gratitude_entries"].insert_one(doc)
    return {"entry": clean_doc(doc)}
