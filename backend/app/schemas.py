from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


LanguageCode = Literal["en", "hi", "mr"]


# --- Auth ---
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    preferred_language: LanguageCode = "en"
    accept_terms: bool = True
    consent_wellness_data: bool = False
    consent_ai_memory: bool = False

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError("Password must include both letters and numbers.")
        return value

    @field_validator("accept_terms")
    @classmethod
    def must_accept_terms(cls, value: bool) -> bool:
        if not value:
            raise ValueError("You must accept the Terms and Wellness Disclaimer to continue.")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=256)
    new_password: str = Field(min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if not any(c.isalpha() for c in value) or not any(c.isdigit() for c in value):
            raise ValueError("Password must include both letters and numbers.")
        return value


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    preferred_language: Optional[LanguageCode] = None
    timezone: Optional[str] = Field(default=None, max_length=64)
    bio: Optional[str] = Field(default=None, max_length=400)
    consent_wellness_data: Optional[bool] = None
    consent_ai_memory: Optional[bool] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=32)


# --- Onboarding ---
class OnboardingRequest(BaseModel):
    primary_goals: List[str] = Field(min_length=1, max_length=8)
    current_challenges: List[str] = Field(default_factory=list, max_length=8)
    stress_level: int = Field(ge=1, le=10)
    sleep_hours_avg: float = Field(ge=1, le=16)
    preferred_language: LanguageCode = "en"
    check_in_time: str = Field(default="09:00", max_length=16)
    support_style: Literal["gentle", "practical", "reflective", "motivational"] = "gentle"
    daily_minutes_available: int = Field(default=10, ge=5, le=120)
    consent_wellness_data: bool = True
    consent_ai_memory: bool = True


# --- Companion ---
class CreateConversationRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=120)
    language: Optional[LanguageCode] = None


class ChatMessageRequest(BaseModel):
    message: str = Field(min_length=1, max_length=3000)
    language: Optional[LanguageCode] = None


class CreateMemoryRequest(BaseModel):
    content: str = Field(min_length=3, max_length=400)
    category: Literal["goal", "preference", "trigger", "strength", "routine", "note"] = "note"
    approved: bool = True


class UpdateMemoryRequest(BaseModel):
    approved: Optional[bool] = None
    content: Optional[str] = Field(default=None, min_length=3, max_length=400)


# --- Mood & Journal ---
class MoodJournalRequest(BaseModel):
    date: Optional[str] = Field(default=None, max_length=16)
    mood_score: int = Field(ge=1, le=5)
    mood_label: Literal["radiant", "calm", "okay", "stressed", "low", "anxious", "grateful", "tired"] = "okay"
    energy_level: int = Field(default=3, ge=1, le=5)
    stress_level: int = Field(default=3, ge=1, le=5)
    sleep_hours: Optional[float] = Field(default=None, ge=0, le=20)
    activity_minutes: Optional[int] = Field(default=None, ge=0, le=720)
    screen_time_hours: Optional[float] = Field(default=None, ge=0, le=24)
    title: str = Field(default="", max_length=140)
    entry_text: str = Field(default="", max_length=5000)
    emotions: List[str] = Field(default_factory=list, max_length=10)
    gratitude_note: str = Field(default="", max_length=600)
    triggers: List[str] = Field(default_factory=list, max_length=8)


# --- Habits ---
class HabitCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    category: Literal["mindfulness", "sleep", "movement", "social", "digital_balance", "gratitude", "hydration", "learning"] = "mindfulness"
    target_frequency: Literal["daily", "weekdays", "weekly"] = "daily"
    reminder_time: Optional[str] = Field(default=None, max_length=16)
    notes: str = Field(default="", max_length=300)


class HabitToggleRequest(BaseModel):
    date: Optional[str] = Field(default=None, max_length=16)


# --- Programs ---
class EnrollProgramRequest(BaseModel):
    program_id: str = Field(min_length=2, max_length=64)


class CompleteProgramDayRequest(BaseModel):
    day_number: int = Field(ge=1, le=30)
    reflection: str = Field(default="", max_length=1000)


# --- Activities & Games ---
class GameScoreRequest(BaseModel):
    game_type: Literal["memory_match", "focus_sequence", "breathing_478", "box_breathing", "grounding_54321"]
    score: int = Field(default=0, ge=0, le=100000)
    duration_seconds: int = Field(default=0, ge=0, le=7200)
    completed: bool = True
    notes: str = Field(default="", max_length=300)


class GratitudeEntryRequest(BaseModel):
    items: List[str] = Field(min_length=1, max_length=5)
    mood_after: Optional[int] = Field(default=None, ge=1, le=5)


# --- Device Connections ---
class DeviceConnectRequest(BaseModel):
    provider: Literal["android_health_connect", "apple_healthkit"]
    permissions: List[str] = Field(default_factory=lambda: ["sleep", "activity", "steps"])
    consent_granted: bool = True


class HealthMetricSyncRequest(BaseModel):
    provider: Literal["android_health_connect", "apple_healthkit", "manual"] = "manual"
    date: Optional[str] = Field(default=None, max_length=16)
    sleep_hours: Optional[float] = Field(default=None, ge=0, le=20)
    activity_minutes: Optional[int] = Field(default=None, ge=0, le=720)
    steps: Optional[int] = Field(default=None, ge=0, le=100000)
    screen_time_hours: Optional[float] = Field(default=None, ge=0, le=24)
    resting_hr: Optional[int] = Field(default=None, ge=30, le=200)


# --- Mentors ---
class MentorRegisterRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=100)
    headline: str = Field(min_length=5, max_length=140)
    bio: str = Field(min_length=20, max_length=1500)
    specialties: List[str] = Field(min_length=1, max_length=8)
    languages: List[str] = Field(min_length=1, max_length=5)
    experience_years: int = Field(ge=0, le=60)
    availability: str = Field(min_length=3, max_length=140)
    credentials: str = Field(default="", max_length=300)
    session_format: Literal["video", "audio", "chat", "flexible"] = "flexible"
    is_peer_mentor: bool = True


class MentorRequestCreate(BaseModel):
    mentor_id: str = Field(min_length=2, max_length=64)
    topic: str = Field(min_length=3, max_length=120)
    message: str = Field(min_length=10, max_length=1500)
    preferred_time: str = Field(default="Flexible", max_length=100)
    preferred_language: LanguageCode = "en"


class MentorRequestStatusUpdate(BaseModel):
    status: Literal["pending", "accepted", "declined", "completed", "cancelled"]
    mentor_note: Optional[str] = Field(default=None, max_length=500)


# --- Reminders & Notifications ---
class ReminderCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    category: Literal["mood_checkin", "breathing", "journal", "habit", "sleep", "hydration", "mentor"] = "mood_checkin"
    time: str = Field(pattern=r"^\d{2}:\d{2}$")
    days: List[str] = Field(default_factory=lambda: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"])
    enabled: bool = True


class ReminderUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=100)
    time: Optional[str] = Field(default=None, pattern=r"^\d{2}:\d{2}$")
    days: Optional[List[str]] = None
    enabled: Optional[bool] = None


# --- Public Contact ---
class ContactMessageRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    subject: str = Field(min_length=3, max_length=140)
    message: str = Field(min_length=10, max_length=3000)
