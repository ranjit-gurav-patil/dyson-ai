from __future__ import annotations

import uuid
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import ReminderCreateRequest, ReminderUpdateRequest
from app.security import get_current_user

router = APIRouter(prefix="/api/notifications", tags=["Notifications & Reminders"])


@router.get("")
def list_notifications(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    items = list(
        db["notifications"].find({"user_id": user["id"]}).sort("created_at", -1).limit(30)
    )
    reminders = list(
        db["reminders"].find({"user_id": user["id"]}).sort("time", 1)
    )
    unread = sum(1 for i in items if not i.get("read"))
    return {
        "notifications": [clean_doc(i) for i in items],
        "unread_count": unread,
        "reminders": [clean_doc(r) for r in reminders],
    }


@router.post("/{notification_id}/read")
def mark_read(
    notification_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    db["notifications"].update_one(
        {"id": notification_id, "user_id": user["id"]},
        {"$set": {"read": True}},
    )
    return {"message": "Marked as read."}


@router.post("/read-all")
def mark_all_read(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    db["notifications"].update_many({"user_id": user["id"], "read": False}, {"$set": {"read": True}})
    return {"message": "All notifications marked as read."}


@router.post("/reminders", status_code=status.HTTP_201_CREATED)
def create_reminder(
    payload: ReminderCreateRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "title": payload.title.strip(),
        "category": payload.category,
        "time": payload.time,
        "days": payload.days,
        "enabled": payload.enabled,
        "created_at": utcnow_iso(),
    }
    db["reminders"].insert_one(doc)
    return {"reminder": clean_doc(doc)}


@router.patch("/reminders/{reminder_id}")
def update_reminder(
    reminder_id: str,
    payload: ReminderUpdateRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    existing = db["reminders"].find_one({"id": reminder_id, "user_id": user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Reminder not found.")
    updates = {k: v for k, v in payload.model_dump(exclude_unset=True).items()}
    if updates:
        db["reminders"].update_one({"id": reminder_id, "user_id": user["id"]}, {"$set": updates})
    return {"reminder": clean_doc(db["reminders"].find_one({"id": reminder_id, "user_id": user["id"]}))}


@router.delete("/reminders/{reminder_id}")
def delete_reminder(
    reminder_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    res = db["reminders"].delete_one({"id": reminder_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reminder not found.")
    return {"message": "Reminder removed."}
