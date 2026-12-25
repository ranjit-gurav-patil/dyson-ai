from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import HabitCreateRequest, HabitToggleRequest
from app.security import get_current_user
from app.services.seed_data import DAILY_MOTIVATION

router = APIRouter(prefix="/api/habits", tags=["Habits & Motivation"])


def _compute_streak(dates: List[str]) -> int:
    if not dates:
        return 0
    date_set = set(dates)
    today = datetime.now(timezone.utc).date()
    cursor = today if today.isoformat() in date_set else today - timedelta(days=1)
    streak = 0
    while cursor.isoformat() in date_set:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


@router.get("")
def list_habits(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    today = datetime.now(timezone.utc).date().isoformat()
    rows = list(db["habits"].find({"user_id": user["id"]}).sort("created_at", 1))
    out = []
    for row in rows:
        item = clean_doc(row) or {}
        dates = item.get("completed_dates", [])
        item["completed_today"] = today in dates
        item["streak"] = _compute_streak(dates)
        out.append(item)

    lang = user.get("preferred_language", "en")
    pool = DAILY_MOTIVATION.get(lang, DAILY_MOTIVATION["en"])
    day_index = datetime.now(timezone.utc).timetuple().tm_yday % len(pool)

    return {
        "habits": out,
        "today": today,
        "daily_motivation": pool[day_index],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_habit(
    payload: HabitCreateRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "title": payload.title.strip(),
        "category": payload.category,
        "target_frequency": payload.target_frequency,
        "reminder_time": payload.reminder_time,
        "notes": payload.notes.strip(),
        "completed_dates": [],
        "created_at": utcnow_iso(),
    }
    db["habits"].insert_one(doc)
    item = clean_doc(doc) or {}
    item["completed_today"] = False
    item["streak"] = 0
    return {"habit": item}


@router.post("/{habit_id}/toggle")
def toggle_habit(
    habit_id: str,
    payload: HabitToggleRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    habit = db["habits"].find_one({"id": habit_id, "user_id": user["id"]})
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")

    target_date = payload.date or datetime.now(timezone.utc).date().isoformat()
    dates = list(habit.get("completed_dates", []))
    if target_date in dates:
        dates.remove(target_date)
        completed = False
    else:
        dates.append(target_date)
        completed = True

    db["habits"].update_one({"id": habit_id, "user_id": user["id"]}, {"$set": {"completed_dates": dates}})
    return {
        "id": habit_id,
        "date": target_date,
        "completed": completed,
        "streak": _compute_streak(dates),
        "completed_dates": dates,
    }


@router.delete("/{habit_id}")
def delete_habit(
    habit_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    res = db["habits"].delete_one({"id": habit_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Habit not found.")
    return {"message": "Habit deleted."}
