from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import MoodJournalRequest
from app.security import get_current_user
from app.services.safety import assess_message_safety

router = APIRouter(prefix="/api/journal", tags=["Mood & Journal"])


def _today_str() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


@router.get("")
def list_entries(
    limit: int = Query(default=30, ge=1, le=120),
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    rows = list(
        db["mood_entries"].find({"user_id": user["id"]}).sort([("date", -1), ("created_at", -1)]).limit(limit)
    )
    return {"entries": [clean_doc(r) for r in rows]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_entry(
    payload: MoodJournalRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    entry_date = payload.date or _today_str()
    combined_text = f"{payload.title} {payload.entry_text} {payload.gratitude_note}".strip()
    safety = assess_message_safety(combined_text, language=user.get("preferred_language", "en"))

    now = utcnow_iso()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "date": entry_date,
        "mood_score": payload.mood_score,
        "mood_label": payload.mood_label,
        "energy_level": payload.energy_level,
        "stress_level": payload.stress_level,
        "sleep_hours": payload.sleep_hours,
        "activity_minutes": payload.activity_minutes,
        "screen_time_hours": payload.screen_time_hours,
        "title": payload.title.strip(),
        "entry_text": payload.entry_text.strip(),
        "emotions": payload.emotions,
        "gratitude_note": payload.gratitude_note.strip(),
        "triggers": payload.triggers,
        "safety_flagged": safety["flagged"],
        "created_at": now,
    }
    db["mood_entries"].insert_one(doc)

    # Mirror quantitative metrics into health_metrics for unified graphs
    if any(v is not None for v in (payload.sleep_hours, payload.activity_minutes, payload.screen_time_hours)):
        metric_update: Dict[str, Any] = {"source": "journal", "updated_at": now}
        if payload.sleep_hours is not None:
            metric_update["sleep_hours"] = payload.sleep_hours
        if payload.activity_minutes is not None:
            metric_update["activity_minutes"] = payload.activity_minutes
        if payload.screen_time_hours is not None:
            metric_update["screen_time_hours"] = payload.screen_time_hours

        existing = db["health_metrics"].find_one({"user_id": user["id"], "date": entry_date})
        if existing:
            db["health_metrics"].update_one({"id": existing["id"]}, {"$set": metric_update})
        else:
            metric_update.update(
                {"id": str(uuid.uuid4()), "user_id": user["id"], "date": entry_date, "created_at": now}
            )
            db["health_metrics"].insert_one(metric_update)

    return {"entry": clean_doc(doc), "safety": safety}


@router.delete("/{entry_id}")
def delete_entry(
    entry_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    result = db["mood_entries"].delete_one({"id": entry_id, "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    return {"message": "Entry deleted."}
