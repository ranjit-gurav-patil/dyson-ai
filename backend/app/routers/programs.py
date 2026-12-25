from __future__ import annotations

import uuid
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import CompleteProgramDayRequest, EnrollProgramRequest
from app.security import get_current_user
from app.services.programs_data import WELLNESS_PROGRAMS, get_program_by_id

router = APIRouter(prefix="/api/programs", tags=["Wellness Programs"])


@router.get("")
def list_programs(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    enrollments = list(db["program_enrollments"].find({"user_id": user["id"]}))
    enroll_map = {e["program_id"]: clean_doc(e) for e in enrollments}

    # Personalize recommended tag based on onboarding goals
    onboarding = db["onboarding_profiles"].find_one({"user_id": user["id"]}) or {}
    goals_text = " ".join(onboarding.get("primary_goals", []) + onboarding.get("current_challenges", [])).lower()

    enriched = []
    for prog in WELLNESS_PROGRAMS:
        enr = enroll_map.get(prog["id"])
        recommended = prog["category"] in goals_text or (
            prog["category"] == "stress" and ("calm" in goals_text or "anx" in goals_text)
        )
        enriched.append(
            {
                **prog,
                "recommended": recommended,
                "enrollment": enr,
                "progress_percent": round(
                    (len(enr.get("completed_days", [])) / prog["duration_days"]) * 100
                )
                if enr
                else 0,
            }
        )
    return {"programs": enriched}


@router.post("/enroll")
def enroll_program(
    payload: EnrollProgramRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    program = get_program_by_id(payload.program_id)
    if not program:
        raise HTTPException(status_code=404, detail="Wellness program not found.")

    db = get_db()
    existing = db["program_enrollments"].find_one(
        {"user_id": user["id"], "program_id": payload.program_id}
    )
    if existing:
        return {"enrollment": clean_doc(existing), "message": "Already enrolled."}

    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "program_id": payload.program_id,
        "completed_days": [],
        "reflections": {},
        "started_at": utcnow_iso(),
        "updated_at": utcnow_iso(),
    }
    db["program_enrollments"].insert_one(doc)
    return {"enrollment": clean_doc(doc), "message": f"Enrolled in {program['title']}."}


@router.post("/{program_id}/complete-day")
def complete_program_day(
    program_id: str,
    payload: CompleteProgramDayRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    program = get_program_by_id(program_id)
    if not program:
        raise HTTPException(status_code=404, detail="Wellness program not found.")
    if payload.day_number > program["duration_days"]:
        raise HTTPException(status_code=400, detail="Day number exceeds program length.")

    db = get_db()
    enr = db["program_enrollments"].find_one({"user_id": user["id"], "program_id": program_id})
    if not enr:
        enr = {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "program_id": program_id,
            "completed_days": [],
            "reflections": {},
            "started_at": utcnow_iso(),
            "updated_at": utcnow_iso(),
        }
        db["program_enrollments"].insert_one(enr)

    completed_days = list(enr.get("completed_days", []))
    if payload.day_number not in completed_days:
        completed_days.append(payload.day_number)
        completed_days.sort()

    reflections = dict(enr.get("reflections", {}))
    if payload.reflection.strip():
        reflections[str(payload.day_number)] = payload.reflection.strip()

    db["program_enrollments"].update_one(
        {"id": enr["id"]},
        {
            "$set": {
                "completed_days": completed_days,
                "reflections": reflections,
                "updated_at": utcnow_iso(),
            }
        },
    )
    updated = db["program_enrollments"].find_one({"id": enr["id"]})
    pct = round((len(completed_days) / program["duration_days"]) * 100)
    return {"enrollment": clean_doc(updated), "progress_percent": pct}
