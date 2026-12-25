from __future__ import annotations

import uuid
from typing import Any, Dict

from fastapi import APIRouter, Request, status

from app.database import get_db, utcnow_iso
from app.schemas import ContactMessageRequest
from app.security import get_client_ip, rate_limiter

router = APIRouter(prefix="/api/contact", tags=["Contact"])


@router.post("", status_code=status.HTTP_201_CREATED)
def submit_contact(payload: ContactMessageRequest, request: Request) -> Dict[str, Any]:
    rate_limiter.check(f"contact:{get_client_ip(request)}", 8)
    db = get_db()
    doc = {
        "id": str(uuid.uuid4()),
        "name": payload.name.strip(),
        "email": payload.email.lower().strip(),
        "subject": payload.subject.strip(),
        "message": payload.message.strip(),
        "created_at": utcnow_iso(),
    }
    db["contact_messages"].insert_one(doc)
    return {
        "message": "Thank you for reaching out. We received your message and will respond thoughtfully.",
        "reference_id": doc["id"][:8],
    }
