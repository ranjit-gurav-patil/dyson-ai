from __future__ import annotations

import uuid
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import (
    ChatMessageRequest,
    CreateConversationRequest,
    CreateMemoryRequest,
    UpdateMemoryRequest,
)
from app.security import get_current_user
from app.services.ai_companion import generate_companion_reply, get_ai_status
from app.services.safety import assess_message_safety

router = APIRouter(prefix="/api/companion", tags=["AI Companion"])


@router.get("/status")
async def companion_status() -> Dict[str, Any]:
    return await get_ai_status()


@router.get("/conversations")
def list_conversations(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    rows = list(
        db["conversations"].find({"user_id": user["id"]}).sort("updated_at", -1).limit(40)
    )
    return {"conversations": [clean_doc(r) for r in rows]}


@router.post("/conversations", status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: CreateConversationRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    now = utcnow_iso()
    lang = payload.language or user.get("preferred_language", "en")
    conv = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "title": (payload.title or "New reflection").strip(),
        "language": lang,
        "message_count": 0,
        "last_message_preview": "",
        "safety_flagged": False,
        "created_at": now,
        "updated_at": now,
    }
    db["conversations"].insert_one(conv)
    return {"conversation": clean_doc(conv)}


@router.get("/conversations/{conversation_id}")
def get_conversation(
    conversation_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    conv = db["conversations"].find_one({"id": conversation_id, "user_id": user["id"]})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    messages = list(
        db["messages"]
        .find({"conversation_id": conversation_id, "user_id": user["id"]})
        .sort("created_at", 1)
    )
    return {"conversation": clean_doc(conv), "messages": [clean_doc(m) for m in messages]}


@router.delete("/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    conv = db["conversations"].find_one({"id": conversation_id, "user_id": user["id"]})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    db["messages"].delete_many({"conversation_id": conversation_id, "user_id": user["id"]})
    db["conversations"].delete_one({"id": conversation_id, "user_id": user["id"]})
    return {"message": "Conversation deleted."}


@router.post("/conversations/{conversation_id}/messages")
async def send_message(
    conversation_id: str,
    payload: ChatMessageRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    conv = db["conversations"].find_one({"id": conversation_id, "user_id": user["id"]})
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    lang = payload.language or conv.get("language") or user.get("preferred_language", "en")
    text = payload.message.strip()
    now = utcnow_iso()

    # 1. Save user message
    user_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conversation_id,
        "user_id": user["id"],
        "role": "user",
        "content": text,
        "language": lang,
        "safety_flagged": False,
        "created_at": now,
    }
    db["messages"].insert_one(user_msg)

    # 2. Run safety detection BEFORE AI call
    safety = assess_message_safety(text, language=lang)
    suggestions: List[str] = []
    provider = "safety-guard"

    if safety["flagged"]:
        reply_text = safety["response"]
        db["messages"].update_one({"id": user_msg["id"]}, {"$set": {"safety_flagged": True}})
        user_msg["safety_flagged"] = True
        db["notifications"].insert_one(
            {
                "id": str(uuid.uuid4()),
                "user_id": user["id"],
                "title": "Support resources are here for you",
                "body": "Tele-MANAS (India, 24/7 free): 14416 or 1800-891-4416 · Emergency: 112 · Global: findahelpline.com",
                "category": "safety",
                "read": False,
                "created_at": utcnow_iso(),
            }
        )
    else:
        history_docs = list(
            db["messages"]
            .find({"conversation_id": conversation_id, "user_id": user["id"]})
            .sort("created_at", 1)
            .limit(20)
        )
        history = [{"role": m["role"], "content": m["content"]} for m in history_docs]

        # Only include user-approved memories if memory consent is enabled
        memories: List[Dict[str, Any]] = []
        if user.get("consent_ai_memory", False):
            memories = list(
                db["memories"]
                .find({"user_id": user["id"], "approved": True})
                .sort("created_at", -1)
                .limit(10)
            )

        recent_moods = list(
            db["mood_entries"].find({"user_id": user["id"]}).sort("date", -1).limit(1)
        )
        recent_mood = recent_moods[0] if recent_moods else None
        onboarding = db["onboarding_profiles"].find_one({"user_id": user["id"]})

        ai_result = await generate_companion_reply(
            user_message=text,
            conversation_history=history,
            user_name=user.get("full_name", "friend"),
            memories=memories,
            recent_mood=recent_mood,
            onboarding=onboarding,
            language=lang,
        )
        reply_text = ai_result["reply"]
        provider = ai_result["provider"]
        suggestions = ai_result.get("suggestions", [])

    assistant_msg = {
        "id": str(uuid.uuid4()),
        "conversation_id": conversation_id,
        "user_id": user["id"],
        "role": "assistant",
        "content": reply_text,
        "language": lang,
        "provider": provider,
        "safety_flagged": safety["flagged"],
        "safety_severity": safety["severity"],
        "resources": safety["resources"],
        "suggestions": suggestions,
        "created_at": utcnow_iso(),
    }
    db["messages"].insert_one(assistant_msg)

    # Auto-title new conversations from first user message
    new_title = conv.get("title", "New reflection")
    if conv.get("message_count", 0) == 0 and new_title in ("New reflection", ""):
        new_title = text[:48] + ("…" if len(text) > 48 else "")

    db["conversations"].update_one(
        {"id": conversation_id, "user_id": user["id"]},
        {
            "$set": {
                "title": new_title,
                "language": lang,
                "last_message_preview": reply_text[:110],
                "safety_flagged": bool(conv.get("safety_flagged") or safety["flagged"]),
                "updated_at": utcnow_iso(),
            },
            "$inc": {"message_count": 2},
        },
    )

    return {
        "user_message": clean_doc(user_msg),
        "assistant_message": clean_doc(assistant_msg),
        "safety": safety,
        "conversation_title": new_title,
    }


# --- User-Approved AI Memory ---
@router.get("/memories")
def list_memories(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    rows = list(db["memories"].find({"user_id": user["id"]}).sort("created_at", -1))
    return {
        "memories": [clean_doc(r) for r in rows],
        "consent_ai_memory": bool(user.get("consent_ai_memory", False)),
    }


@router.post("/memories", status_code=status.HTTP_201_CREATED)
def create_memory(
    payload: CreateMemoryRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "content": payload.content.strip(),
        "category": payload.category,
        "approved": payload.approved,
        "source": "user",
        "created_at": utcnow_iso(),
    }
    db["memories"].insert_one(doc)
    return {"memory": clean_doc(doc)}


@router.patch("/memories/{memory_id}")
def update_memory(
    memory_id: str,
    payload: UpdateMemoryRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    existing = db["memories"].find_one({"id": memory_id, "user_id": user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Memory item not found.")
    updates: Dict[str, Any] = {}
    if payload.approved is not None:
        updates["approved"] = payload.approved
    if payload.content is not None:
        updates["content"] = payload.content.strip()
    if updates:
        db["memories"].update_one({"id": memory_id, "user_id": user["id"]}, {"$set": updates})
    return {"memory": clean_doc(db["memories"].find_one({"id": memory_id, "user_id": user["id"]}))}


@router.delete("/memories/{memory_id}")
def delete_memory(
    memory_id: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    result = db["memories"].delete_one({"id": memory_id, "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Memory item not found.")
    return {"message": "Memory removed."}
