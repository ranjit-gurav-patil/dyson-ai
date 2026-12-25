"""Comprehensive end-to-end API test suite for MindBloom AI."""

from __future__ import annotations

import os
import sys
from pathlib import Path

os.environ["MINDBLOOM_MEMORY_ONLY"] = "1"
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402
from app.services.safety import assess_message_safety  # noqa: E402


def test_health_and_root():
    with TestClient(app) as client:
        r = client.get("/api/health")
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "ok"
        assert body["paid_apis_used"] is False


def test_safety_detection_multilingual():
    assert assess_message_safety("I want to kill myself", "en")["flagged"] is True
    assert assess_message_safety("मैं आत्महत्या करना चाहता हूँ", "hi")["flagged"] is True
    assert assess_message_safety("मला जगायचं नाही", "mr")["flagged"] is True
    assert assess_message_safety("I had a nice walk in the morning", "en")["flagged"] is False


def test_full_user_journey_flow():
    with TestClient(app) as client:
        # 1. Register
        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Ananya Test",
                "email": "ananya.test@example.com",
                "password": "CalmPassword123",
                "preferred_language": "en",
                "accept_terms": True,
                "consent_wellness_data": True,
                "consent_ai_memory": True,
            },
        )
        assert reg.status_code == 201
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 2. Protected route rejects unauthenticated
        assert client.get("/api/auth/me").status_code == 401

        # 3. Onboarding
        ob = client.post(
            "/api/onboarding",
            headers=headers,
            json={
                "primary_goals": ["Reduce daily stress", "Quiet overthinking"],
                "current_challenges": ["Work or study pressure"],
                "stress_level": 6,
                "sleep_hours_avg": 6.5,
                "preferred_language": "en",
                "check_in_time": "21:00",
                "support_style": "gentle",
                "daily_minutes_available": 10,
                "consent_wellness_data": True,
                "consent_ai_memory": True,
            },
        )
        assert ob.status_code == 200
        assert ob.json()["user"]["onboarding_completed"] is True

        # 4. Mood journal
        j = client.post(
            "/api/journal",
            headers=headers,
            json={
                "mood_score": 4,
                "mood_label": "calm",
                "energy_level": 4,
                "stress_level": 2,
                "sleep_hours": 7.5,
                "activity_minutes": 30,
                "screen_time_hours": 3.5,
                "title": "Peaceful morning",
                "entry_text": "Took a quiet walk without my phone.",
                "gratitude_note": "Morning sun",
            },
        )
        assert j.status_code == 201

        # 5. Dashboard reflects REAL logged entry
        dash = client.get("/api/insights/dashboard?days=14", headers=headers)
        assert dash.status_code == 200
        assert dash.json()["summary"]["avg_mood"] == 4.0
        assert dash.json()["summary"]["avg_sleep_hours"] == 7.5

        # 6. Companion conversation + safety trigger
        conv = client.post("/api/companion/conversations", headers=headers, json={"title": "Check-in"})
        assert conv.status_code == 201
        cid = conv.json()["conversation"]["id"]

        msg = client.post(
            f"/api/companion/conversations/{cid}/messages",
            headers=headers,
            json={"message": "I'm feeling really stressed about deadlines", "language": "en"},
        )
        assert msg.status_code == 200
        assert msg.json()["safety"]["flagged"] is False
        assert len(msg.json()["assistant_message"]["content"]) > 20

        # Crisis detection
        crisis = client.post(
            f"/api/companion/conversations/{cid}/messages",
            headers=headers,
            json={"message": "I want to hurt myself", "language": "en"},
        )
        assert crisis.status_code == 200
        assert crisis.json()["safety"]["flagged"] is True
        assert "14416" in crisis.json()["assistant_message"]["content"]

        # 7. Programs enroll & complete day
        enr = client.post("/api/programs/enroll", headers=headers, json={"program_id": "calm-reset-7"})
        assert enr.status_code == 200
        comp = client.post(
            "/api/programs/calm-reset-7/complete-day",
            headers=headers,
            json={"day_number": 1, "reflection": "Felt lighter!"},
        )
        assert comp.status_code == 200
        assert comp.json()["progress_percent"] > 0

        # 8. Devices connect & manual sync
        dc = client.post(
            "/api/devices/connect",
            headers=headers,
            json={"provider": "android_health_connect", "consent_granted": True},
        )
        assert dc.status_code == 200

        # 9. Mentors directory & request
        mentors = client.get("/api/mentors").json()["mentors"]
        assert len(mentors) >= 4
        mr = client.post(
            "/api/mentors/requests",
            headers=headers,
            json={
                "mentor_id": mentors[0]["id"],
                "topic": "Managing exam stress",
                "message": "Would love a 20 minute chat on calming routines.",
            },
        )
        assert mr.status_code == 201

        # 10. Forgot & reset password flow
        fp = client.post("/api/auth/forgot-password", json={"email": "ananya.test@example.com"})
        assert fp.status_code == 200
        dev_token = fp.json().get("dev_reset_token")
        assert dev_token is not None
        rp = client.post(
            "/api/auth/reset-password",
            json={"token": dev_token, "new_password": "NewCalmPassword456"},
        )
        assert rp.status_code == 200

        # Login with new password succeeds
        li = client.post(
            "/api/auth/login",
            json={"email": "ananya.test@example.com", "password": "NewCalmPassword456"},
        )
        assert li.status_code == 200

        # 11. Logout revokes token
        out_token = li.json()["access_token"]
        lo = client.post("/api/auth/logout", headers={"Authorization": f"Bearer {out_token}"})
        assert lo.status_code == 200
        assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {out_token}"}).status_code == 401
