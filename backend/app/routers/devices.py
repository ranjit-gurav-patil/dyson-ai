"""
Device integration-ready architecture for Android Health Connect and Apple HealthKit.

Web browsers cannot directly query OS-level HealthKit or Health Connect stores without
a native companion app bridge (e.g. Capacitor / React Native / Flutter). This module
implements the consent model, webhook/sync schema, connection state, manual metric
entry, and architecture metadata so a mobile client can plug straight into these endpoints.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException

from app.database import clean_doc, get_db, utcnow_iso
from app.schemas import DeviceConnectRequest, HealthMetricSyncRequest
from app.security import get_current_user

router = APIRouter(prefix="/api/devices", tags=["Device Connections"])

SUPPORTED_PROVIDERS: List[Dict[str, Any]] = [
    {
        "id": "android_health_connect",
        "name": "Android Health Connect",
        "platform": "Android 14+ (or Health Connect app)",
        "supported_metrics": ["sleep", "activity", "steps", "resting_hr"],
        "integration_mode": "native_bridge_ready",
        "description": (
            "Consent-gated REST ingestion endpoint prepared for Android Health Connect "
            "via our companion mobile bridge. Manual logging works right away in the web app."
        ),
        "sdk_reference": "androidx.health.connect:connect-client",
    },
    {
        "id": "apple_healthkit",
        "name": "Apple HealthKit",
        "platform": "iOS 16+ / watchOS",
        "supported_metrics": ["sleep", "activity", "steps", "resting_hr"],
        "integration_mode": "native_bridge_ready",
        "description": (
            "Consent-gated sync contract prepared for Apple HealthKit HKHealthStore "
            "through an iOS companion wrapper. Manual logging works right away in the web app."
        ),
        "sdk_reference": "HealthKit.HKHealthStore",
    },
]


@router.get("")
def list_connections(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    db = get_db()
    rows = list(db["device_connections"].find({"user_id": user["id"]}))
    conn_map = {r["provider"]: clean_doc(r) for r in rows}

    providers = []
    for p in SUPPORTED_PROVIDERS:
        providers.append(
            {
                **p,
                "connection": conn_map.get(p["id"]),
            }
        )

    recent_metrics = list(
        db["health_metrics"].find({"user_id": user["id"]}).sort("date", -1).limit(14)
    )
    return {
        "providers": providers,
        "recent_metrics": [clean_doc(m) for m in recent_metrics],
        "sync_endpoint": "/api/devices/sync",
        "note": (
            "Browser apps cannot access Apple HealthKit or Android Health Connect directly without "
            "a native mobile bridge. MindBloom AI provides the full consent & REST sync API ready "
            "for mobile integration, plus manual wellness logging today."
        ),
    }


@router.post("/connect")
def connect_device(
    payload: DeviceConnectRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    if not payload.consent_granted:
        raise HTTPException(
            status_code=400,
            detail="Explicit health data consent is required before connecting a device integration.",
        )

    db = get_db()
    now = utcnow_iso()
    existing = db["device_connections"].find_one(
        {"user_id": user["id"], "provider": payload.provider}
    )
    doc = {
        "user_id": user["id"],
        "provider": payload.provider,
        "status": "ready_awaiting_mobile_bridge",
        "permissions": payload.permissions,
        "consent_granted": True,
        "consent_at": now,
        "last_synced_at": None,
        "updated_at": now,
    }
    if existing:
        db["device_connections"].update_one({"id": existing["id"]}, {"$set": doc})
        doc["id"] = existing["id"]
    else:
        doc["id"] = str(uuid.uuid4())
        doc["created_at"] = now
        db["device_connections"].insert_one(doc)

    # Reflect wellness data consent
    db["users"].update_one(
        {"id": user["id"]},
        {"$set": {"consent_wellness_data": True, "consent_updated_at": now}},
    )
    return {
        "connection": clean_doc(doc),
        "message": "Consent saved. Integration is ready for mobile bridge sync or manual entries.",
    }


@router.delete("/disconnect/{provider}")
def disconnect_device(
    provider: str,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    db["device_connections"].delete_one({"user_id": user["id"], "provider": provider})
    return {"message": f"{provider} connection removed."}


@router.post("/sync")
def sync_health_metrics(
    payload: HealthMetricSyncRequest,
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    """Ingest health metrics from a mobile bridge (Health Connect / HealthKit) or manual entry."""
    db = get_db()
    target_date = payload.date or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    now = utcnow_iso()

    updates: Dict[str, Any] = {
        "source": payload.provider,
        "updated_at": now,
    }
    if payload.sleep_hours is not None:
        updates["sleep_hours"] = payload.sleep_hours
    if payload.activity_minutes is not None:
        updates["activity_minutes"] = payload.activity_minutes
    if payload.steps is not None:
        updates["steps"] = payload.steps
    if payload.screen_time_hours is not None:
        updates["screen_time_hours"] = payload.screen_time_hours
    if payload.resting_hr is not None:
        updates["resting_hr"] = payload.resting_hr

    existing = db["health_metrics"].find_one({"user_id": user["id"], "date": target_date})
    if existing:
        db["health_metrics"].update_one({"id": existing["id"]}, {"$set": updates})
        saved = db["health_metrics"].find_one({"id": existing["id"]})
    else:
        doc = {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "date": target_date,
            "created_at": now,
            **updates,
        }
        db["health_metrics"].insert_one(doc)
        saved = doc

    if payload.provider in ("android_health_connect", "apple_healthkit"):
        db["device_connections"].update_one(
            {"user_id": user["id"], "provider": payload.provider},
            {"$set": {"last_synced_at": now, "status": "connected"}},
        )

    return {"metric": clean_doc(saved), "message": "Wellness metrics saved."}
