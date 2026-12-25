"""Seed data for mentors, daily motivation quotes, and mindfulness exercises."""

from __future__ import annotations

from typing import Any, Dict, List


SEED_MENTORS: List[Dict[str, Any]] = [
    {
        "id": "mentor-ananya-kulkarni",
        "display_name": "Ananya Kulkarni",
        "headline": "Stress Resilience & Mindfulness Peer Mentor",
        "bio": (
            "With 6 years guiding working professionals and university students through burnout and "
            "overthinking, Ananya blends practical journaling habits with calm breathwork. "
            "She believes small daily kindnesses create lasting inner steadiness."
        ),
        "specialties": ["Stress Management", "Overthinking", "Work-Life Balance", "Mindfulness"],
        "languages": ["English", "Marathi", "Hindi"],
        "experience_years": 6,
        "availability": "Tue, Thu & Sat · 6 PM – 9 PM IST",
        "credentials": "Certified Mindfulness Facilitator (Non-clinical peer support)",
        "session_format": "video",
        "is_peer_mentor": True,
        "verified": True,
        "rating": 4.9,
        "sessions_completed": 142,
        "avatar_initials": "AK",
        "accent": "sage",
    },
    {
        "id": "mentor-rohan-deshmukh",
        "display_name": "Rohan Deshmukh",
        "headline": "Confidence, Study Focus & Youth Growth Coach",
        "bio": (
            "Rohan supports students and early-career builders experiencing exam anxiety, self-doubt, "
            "or demotivation. Sessions are structured, encouraging, and focused on achievable weekly goals."
        ),
        "specialties": ["Confidence", "Motivation", "Study Stress", "Habit Building"],
        "languages": ["English", "Marathi", "Hindi"],
        "experience_years": 5,
        "availability": "Mon–Fri · 7 PM – 10 PM IST",
        "credentials": "Peer Wellness Mentor & ICF-aligned Coach",
        "session_format": "flexible",
        "is_peer_mentor": True,
        "verified": True,
        "rating": 4.8,
        "sessions_completed": 98,
        "avatar_initials": "RD",
        "accent": "terracotta",
    },
    {
        "id": "mentor-meera-iyer",
        "display_name": "Meera Iyer",
        "headline": "Sleep Hygiene & Digital Balance Guide",
        "bio": (
            "Meera helps people reclaim restful sleep, tame late-night scrolling, and design gentle "
            "evening routines that actually stick — without guilt or rigid perfectionism."
        ),
        "specialties": ["Sleep Health", "Digital Balance", "Burnout Recovery", "Gratitude"],
        "languages": ["English", "Hindi"],
        "experience_years": 8,
        "availability": "Wed, Fri & Sun · 10 AM – 1 PM IST",
        "credentials": "Holistic Wellness Educator (Non-clinical)",
        "session_format": "audio",
        "is_peer_mentor": True,
        "verified": True,
        "rating": 4.9,
        "sessions_completed": 185,
        "avatar_initials": "MI",
        "accent": "lavender",
    },
    {
        "id": "mentor-kabir-sharma",
        "display_name": "Kabir Sharma",
        "headline": "Navigating Loneliness & Life Transitions Mentor",
        "bio": (
            "Moving cities, changing careers, or feeling quietly lonely can shake your sense of belonging. "
            "Kabir creates a warm, judgment-free space to reflect, rebuild community, and take steady next steps."
        ),
        "specialties": ["Loneliness", "Life Transitions", "Communication", "Emotional Clarity"],
        "languages": ["English", "Hindi"],
        "experience_years": 4,
        "availability": "Daily · Flexible chat & weekends",
        "credentials": "Trained Peer Listening Volunteer",
        "session_format": "chat",
        "is_peer_mentor": True,
        "verified": True,
        "rating": 4.8,
        "sessions_completed": 76,
        "avatar_initials": "KS",
        "accent": "ocean",
    },
]


DAILY_MOTIVATION: Dict[str, List[Dict[str, str]]] = {
    "en": [
        {"quote": "You don't have to bloom all at once. Quiet roots still mean you're growing.", "prompt": "What is one small thing you handled gently this week?"},
        {"quote": "Rest is not a reward for finishing everything; it is what lets you continue.", "prompt": "Where can you soften your expectations by 10% today?"},
        {"quote": "Not every thought that visits your mind deserves to move in permanently.", "prompt": "Which thought are you ready to let pass like a cloud today?"},
        {"quote": "Tiny consistent steps quietly outperform exhausting bursts of perfectionism.", "prompt": "What is the easiest 2-minute step toward your calm today?"},
        {"quote": "Your feelings are signals asking for care, not verdicts on your worth.", "prompt": "What does your mind need most right now: rest, clarity, or connection?"},
        {"quote": "Progress often looks like returning to your breath a little sooner than last month.", "prompt": "Name one quiet way you've grown over the past year."},
        {"quote": "You are allowed to be both a work in progress and deeply worthy of kindness today.", "prompt": "Write one encouraging sentence to your future self tonight."},
    ],
    "hi": [
        {"quote": "आपको एक ही दिन में खिलने की ज़रूरत नहीं है — शांत जड़ें भी बढ़ रही होती हैं।", "prompt": "आज आप खुद के प्रति थोड़ी नरमी कैसे दिखा सकते/सकती हैं?"},
        {"quote": "आराम काम पूरा होने का इनाम नहीं, बल्कि आगे बढ़ने की ताकत है।", "prompt": "आज कौन-सा एक छोटा ब्रेक आपके मन को हल्का करेगा?"},
        {"quote": "हर आने वाला विचार सच नहीं होता — कुछ को बस गुज़र जाने दें।", "prompt": "आज आप किस चिंता को थोड़ी देर के लिए किनारे रख सकते/सकती हैं?"},
        {"quote": "बड़े बदलाव छोटे, लगातार कदमों से ही जन्म लेते हैं।", "prompt": "आज शांति की दिशा में आपका 2 मिनट का कदम क्या होगा?"},
    ],
    "mr": [
        {"quote": "एकाच दिवसात फुलायची घाई नाही — शांत मुळेही हळूहळू वाढतच असतात.", "prompt": "आज तुम्ही स्वतःशी थोडे सौम्यपणे कसे वागू शकता?"},
        {"quote": "विश्रांती म्हणजे आळस नाही; ती पुन्हा उभारी घेण्याची ताकद आहे.", "prompt": "आज १० मिनिटांचा कोणता विराम तुमच्या मनाला शांत करेल?"},
        {"quote": "मनात येणारा प्रत्येक विचार सत्य नसतो — काहींना शांतपणे जाऊ द्या.", "prompt": "आज कोणती चिंता तुम्ही बाजूला ठेवू इच्छिता?"},
        {"quote": "लहान पण सातत्यपूर्ण पावलेच खरी प्रगती घडवतात.", "prompt": "आज आनंदाकडे जाणारे तुमचे २ मिनिटांचे छोटे पाऊल कोणते?"},
    ],
}


def ensure_seed_mentors(db: Any) -> None:
    col = db["mentors"]
    for mentor in SEED_MENTORS:
        existing = col.find_one({"id": mentor["id"]})
        if not existing:
            col.insert_one(dict(mentor))
