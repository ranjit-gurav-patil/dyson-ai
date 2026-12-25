from __future__ import annotations

import uuid
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import (
    MentorRegisterRequest,
    MentorRequestCreate,
    MentorRequestStatusUpdate,
)
from app.security import get_current_user, get_optional_user

router = APIRouter(prefix="/api/mentors", tags=["Mentors"])


@router.get("")
def list_mentors(
    specialty: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
) -> Dict[str, Any]:
    db = get_db()
    rows = list(db["mentors"].find({}))
    out = []
    for row in rows:
        m = clean_doc(row) or {}
        if specialty and not any(specialty.lower() in s.lower() for s in m.get("specialties", [])):
            continue
        if language and not any(language.lower() in l.lower() for l in m.get("languages", [])):
            continue
        if search:
            q = search.lower()
            haystack = " ".join(
                [
                    m.get("display_name", ""),
                    m.get("headline", ""),
                    m.get("bio", ""),
                    " ".join(m.get("specialties", [])),
                ]
            ).lower()
            if q not in haystack:
                continue
        out.append(m)
    return {"mentors": out}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_mentor(
    payload: MentorRegisterRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    existing = db["mentors"].find_one({"user_id": user["id"]})
    initials = "".join(part[0].upper() for part in payload.display_name.split()[:2]) or "MB"
    now = utcnow_iso()

    doc = {
        "user_id": user["id"],
        "display_name": payload.display_name.strip(),
        "headline": payload.headline.strip(),
        "bio": payload.bio.strip(),
        "specialties": payload.specialties,
        "languages": payload.languages,
        "experience_years": payload.experience_years,
        "availability": payload.availability.strip(),
        "credentials": payload.credentials.strip(),
        "session_format": payload.session_format,
        "is_peer_mentor": payload.is_peer_mentor,
        "verified": False,
        "rating": 5.0,
        "sessions_completed": 0,
        "avatar_initials": initials,
        "accent": "sage",
        "updated_at": now,
    }
    if existing:
        db["mentors"].update_one({"id": existing["id"]}, {"$set": doc})
        doc["id"] = existing["id"]
    else:
        doc["id"] = f"mentor-{str(uuid.uuid4())[:8]}"
        doc["created_at"] = now
        db["mentors"].insert_one(doc)

    return {
        "mentor": clean_doc(doc),
        "message": "Your mentor profile is live! Note: peer mentor profiles do not represent licensed clinical therapy unless verified.",
    }


@router.post("/requests", status_code=status.HTTP_201_CREATED)
def create_mentor_request(
    payload: MentorRequestCreate,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    mentor = db["mentors"].find_one({"id": payload.mentor_id})
    if not mentor:
        raise HTTPException(status_code=404, detail="Mentor not found.")

    now = utcnow_iso()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "requester_name": user.get("full_name", "MindBloom Member"),
        "mentor_id": payload.mentor_id,
        "mentor_name": mentor.get("display_name", "Mentor"),
        "topic": payload.topic.strip(),
        "message": payload.message.strip(),
        "preferred_time": payload.preferred_time.strip(),
        "preferred_language": payload.preferred_language,
        "status": "pending",
        "mentor_note": "",
        "created_at": now,
        "updated_at": now,
    }
    db["mentor_requests"].insert_one(doc)
    db["notifications"].insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "title": f"Mentoring request sent to {mentor.get('display_name')}",
            "body": f"Topic: {payload.topic}. Status is currently pending review.",
            "category": "mentor",
            "read": False,
            "created_at": now,
        }
    )
    return {"request": clean_doc(doc)}


@router.get("/requests")
def list_my_requests(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    sent = list(
        db["mentor_requests"].find({"user_id": user["id"]}).sort("created_at", -1)
    )
    my_mentor = db["mentors"].find_one({"user_id": user["id"]})
    incoming = []
    if my_mentor:
        incoming = list(
            db["mentor_requests"].find({"mentor_id": my_mentor["id"]}).sort("created_at", -1)
        )
    return {
        "sent": [clean_doc(r) for r in sent],
        "incoming": [clean_doc(r) for r in incoming],
        "my_mentor_profile": clean_doc(my_mentor),
    }


@router.patch("/requests/{request_id}")
def update_request_status(
    request_id: str,
    payload: MentorRequestStatusUpdate,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    req = db["mentor_requests"].find_one({"id": request_id})
    if not req:
        raise HTTPException(status_code=404, detail="Mentoring request not found.")

    my_mentor = db["mentors"].find_one({"user_id": user["id"]})
    is_owner = req.get("user_id") == user["id"]
    is_mentor = bool(my_mentor and req.get("mentor_id") == my_mentor["id"])

    if not is_owner and not is_mentor:
        raise HTTPException(status_code=403, detail="Not authorized to update this request.")

    if is_owner and not is_mentor and payload.status != "cancelled":
        raise HTTPException(status_code=403, detail="Requesters can only cancel pending requests.")

    updates: Dict[str, Any] = {"status": payload.status, "updated_at": utcnow_iso()}
    if payload.mentor_note is not None:
        updates["mentor_note"] = payload.mentor_note.strip()

    db["mentor_requests"].update_one({"id": request_id}, {"$set": updates})
    return {"request": clean_doc(db["mentor_requests"].find_one({"id": request_id}))}


@router.get("/stats")
def public_mentor_stats(_: Optional[Dict[str, Any]] = Depends(get_optional_user)) -> Dict[str, Any]:
    db = get_db()
    return {"total_mentors": db["mentors"].count_documents({})}
