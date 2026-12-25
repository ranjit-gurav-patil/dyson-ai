from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, Query

from app.database import get_db
from app.security import get_current_user
from app.services.seed_data import DAILY_MOTIVATION

router = APIRouter(prefix="/api/insights", tags=["Dashboard & Insights"])


def _average(values: List[float]) -> float:
    return round(sum(values) / len(values), 2) if values else 0.0


@router.get("/dashboard")
def get_dashboard(
    days: int = Query(default=14, ge=7, le=30),
    user: Dict[str, Any] = Depends(get_current_user),
) -> Dict[str, Any]:
    db = get_db()
    uid = user["id"]
    today = datetime.now(timezone.utc).date()
    start_date = (today - timedelta(days=days - 1)).isoformat()

    mood_rows = list(
        db["mood_entries"].find({"user_id": uid}).sort("date", -1).limit(60)
    )
    metric_rows = list(
        db["health_metrics"].find({"user_id": uid}).sort("date", -1).limit(60)
    )
    habits = list(db["habits"].find({"user_id": uid}))
    enrollments = list(db["program_enrollments"].find({"user_id": uid}))
    activity_logs = list(db["activity_logs"].find({"user_id": uid}).sort("created_at", -1).limit(30))
    unread_count = db["notifications"].count_documents({"user_id": uid, "read": False})
    gratitude_count = db["gratitude_entries"].count_documents({"user_id": uid})

    # Build day-by-day lookup (NEVER fabricate medical readings; use null when user hasn't logged)
    mood_by_date: Dict[str, List[Dict[str, Any]]] = {}
    for m in mood_rows:
        mood_by_date.setdefault(m["date"], []).append(m)

    metrics_by_date: Dict[str, Dict[str, Any]] = {}
    for h in metric_rows:
        metrics_by_date[h["date"]] = h

    series: List[Dict[str, Any]] = []
    mood_vals: List[float] = []
    sleep_vals: List[float] = []
    activity_vals: List[float] = []
    screen_vals: List[float] = []

    for offset in range(days - 1, -1, -1):
        d = (today - timedelta(days=offset)).isoformat()
        day_moods = mood_by_date.get(d, [])
        hm = metrics_by_date.get(d, {})

        mood_score = _average([float(x["mood_score"]) for x in day_moods]) if day_moods else None
        stress_score = _average([float(x.get("stress_level", 3)) for x in day_moods]) if day_moods else None

        sleep_h = hm.get("sleep_hours")
        if sleep_h is None and day_moods:
            s_list = [float(x["sleep_hours"]) for x in day_moods if x.get("sleep_hours") is not None]
            sleep_h = _average(s_list) if s_list else None

        act_m = hm.get("activity_minutes")
        if act_m is None and day_moods:
            a_list = [float(x["activity_minutes"]) for x in day_moods if x.get("activity_minutes") is not None]
            act_m = round(_average(a_list)) if a_list else None

        scr_h = hm.get("screen_time_hours")
        if scr_h is None and day_moods:
            sc_list = [float(x["screen_time_hours"]) for x in day_moods if x.get("screen_time_hours") is not None]
            scr_h = _average(sc_list) if sc_list else None

        if mood_score is not None:
            mood_vals.append(mood_score)
        if sleep_h is not None:
            sleep_vals.append(float(sleep_h))
        if act_m is not None:
            activity_vals.append(float(act_m))
        if scr_h is not None:
            screen_vals.append(float(scr_h))

        series.append(
            {
                "date": d,
                "label": (today - timedelta(days=offset)).strftime("%b %d"),
                "mood": mood_score,
                "stress": stress_score,
                "sleep_hours": sleep_h,
                "activity_minutes": act_m,
                "screen_time_hours": scr_h,
                "steps": hm.get("steps"),
            }
        )

    today_str = today.isoformat()
    completed_today = sum(1 for h in habits if today_str in h.get("completed_dates", []))
    total_habits = len(habits)

    # Mood distribution
    distribution: Dict[str, int] = {}
    for m in mood_rows:
        lbl = m.get("mood_label", "okay")
        distribution[lbl] = distribution.get(lbl, 0) + 1

    # Honest, data-grounded observations (no fabricated diagnostics)
    observations: List[str] = []
    if mood_vals:
        observations.append(
            f"Your average logged mood across the last {days} days is { _average(mood_vals) } / 5 ({len(mood_vals)} day(s) logged)."
        )
    else:
        observations.append(
            "No mood check-ins logged yet. Start with a 20-second mood entry to unlock personal trend graphs."
        )
    if sleep_vals:
        avg_sleep = _average(sleep_vals)
        observations.append(
            f"Logged sleep averages {avg_sleep} hrs/night."
            + (" Nice consistency!" if 7 <= avg_sleep <= 9 else " Consider a gentler wind-down routine when possible.")
        )
    if screen_vals:
        avg_scr = _average(screen_vals)
        observations.append(f"Average logged screen time is {avg_scr} hrs/day.")
    if total_habits:
        observations.append(f"Today you completed {completed_today} of {total_habits} daily wellness habit(s).")

    lang = user.get("preferred_language", "en")
    pool = DAILY_MOTIVATION.get(lang, DAILY_MOTIVATION["en"])
    motivation = pool[today.timetuple().tm_yday % len(pool)]

    return {
        "window_days": days,
        "start_date": start_date,
        "summary": {
            "avg_mood": _average(mood_vals) if mood_vals else None,
            "avg_sleep_hours": _average(sleep_vals) if sleep_vals else None,
            "avg_activity_minutes": round(_average(activity_vals)) if activity_vals else None,
            "avg_screen_time_hours": _average(screen_vals) if screen_vals else None,
            "journal_entries_count": len(mood_rows),
            "habits_completed_today": completed_today,
            "habits_total": total_habits,
            "programs_enrolled": len(enrollments),
            "activities_completed": len(activity_logs),
            "gratitude_count": gratitude_count,
            "unread_notifications": unread_count,
            "logged_days_count": len(mood_vals),
        },
        "series": series,
        "mood_distribution": [{"mood": k, "count": v} for k, v in distribution.items()],
        "observations": observations,
        "daily_motivation": motivation,
        "disclaimer": "Insights reflect only your self-logged or connected wellness entries and are not medical diagnoses.",
    }
