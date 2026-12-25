"""
Safety detection for self-harm, suicidal ideation, and severe emotional crisis
across English, Hindi, and Marathi.

Runs BEFORE any AI model call so supportive human and emergency resources
are always shown immediately. Never claims to diagnose or replace emergency care.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List


CRISIS_PATTERNS_HIGH: List[str] = [
    # English
    r"\bkill\s+myself\b",
    r"\bend\s+my\s+life\b",
    r"\bsuicid(e|al)\b",
    r"\bwant\s+to\s+die\b",
    r"\bbetter\s+off\s+dead\b",
    r"\bself[\s-]?harm\b",
    r"\bhurt\s+myself\b",
    r"\bcut\s+myself\b",
    r"\bno\s+reason\s+to\s+live\b",
    r"\boverdose\b",
    r"\bjump\s+off\b",
    r"\bhang\s+myself\b",
    r"\bi\s+can'?t\s+go\s+on\b",
    r"\bdon'?t\s+want\s+to\s+be\s+alive\b",
    r"\bwish\s+i\s+(was|were)\s+dead\b",
    # Hindi (Devanagari & transliterated)
    r"आत्महत्या",
    r"खुद\s*को\s*खत्म",
    r"मरना\s*चाहता",
    r"मरना\s*चाहती",
    r"जीना\s*नहीं\s*चाहता",
    r"जीना\s*नहीं\s*चाहती",
    r"खुद\s*को\s*नुकसान",
    r"जान\s*देना",
    r"\bmarna\s+chahta\b",
    r"\bmarna\s+chahti\b",
    r"\bjeena\s+nahi\b",
    r"\bkhud\s+ko\s+khatam\b",
    r"\bjaan\s+dena\b",
    # Marathi (Devanagari & transliterated)
    r"आत्महत्या",
    r"जीव\s*द्यायचा",
    r"जगायचं\s*नाही",
    r"मरायचं\s*आहे",
    r"स्वतःला\s*इजा",
    r"स्वतःला\s*संपवायचं",
    r"\bjagaycha\s+nahi\b",
    r"\bmaraycha\s+aahe\b",
    r"\bjeev\s+dyaycha\b",
]

CRISIS_PATTERNS_MODERATE: List[str] = [
    r"\bhopeless\b",
    r"\bworthless\b",
    r"\bnobody\s+cares\b",
    r"\ball\s+alone\b",
    r"\bcan'?t\s+take\s+(it|this)\s+anymore\b",
    r"\bi'?m\s+a\s+burden\b",
    r"\bfeel\s+empty\b",
    r"\bnothing\s+matters\b",
    r"कोई\s*फर्क\s*नहीं",
    r"बिल्कुल\s*अकेला",
    r"बिल्कुल\s*अकेली",
    r"निराश",
    r"एकटं\s*वाटतं",
    r"काहीच\s*अर्थ\s*नाही",
]


EMERGENCY_RESOURCES: List[Dict[str, str]] = [
    {
        "region": "India (24/7 Free)",
        "name": "Tele-MANAS (Govt. of India)",
        "contact": "14416 or 1800-891-4416",
        "note": "Free, confidential mental health support in 20+ languages including Marathi & Hindi.",
    },
    {
        "region": "India (24/7 Free)",
        "name": "KIRAN Helpline",
        "contact": "1800-599-0019",
        "note": "National mental health rehabilitation helpline.",
    },
    {
        "region": "India",
        "name": "iCall (TISS Mumbai)",
        "contact": "9152987821",
        "note": "Mon–Sat, 8 AM–10 PM · English, Hindi & Marathi.",
    },
    {
        "region": "India (24/7)",
        "name": "Emergency Services",
        "contact": "112",
        "note": "Immediate emergency medical assistance.",
    },
    {
        "region": "USA / Canada (24/7)",
        "name": "988 Suicide & Crisis Lifeline",
        "contact": "Call or text 988",
        "note": "Free and confidential crisis support.",
    },
    {
        "region": "Global",
        "name": "Find a Helpline",
        "contact": "https://findahelpline.com",
        "note": "Free, confidential local support lines worldwide.",
    },
]


SAFETY_RESPONSES: Dict[str, str] = {
    "en": (
        "I'm really glad you told me this, and I want you to know you matter. "
        "It sounds like you're carrying a very heavy weight right now. "
        "I'm an AI wellness companion, not a doctor or emergency service, so I can't provide crisis care — "
        "and you deserve real human support right now.\n\n"
        "Please consider reaching out to someone who can sit with you through this:\n"
        "• Call or text a trusted friend, family member, or counselor.\n"
        "• India (24/7 free, English/Hindi/Marathi): Tele-MANAS **14416** or **1800-891-4416**\n"
        "• Immediate danger: Call **112** (India) or **988** (US/Canada) or your local emergency number.\n\n"
        "If you're safe right now, we can also take one slow breath together. You don't have to face this alone."
    ),
    "hi": (
        "मुझे खुशी है कि आपने यह बात साझा की। आपका जीवन और आपकी भावनाएँ बेहद महत्वपूर्ण हैं। "
        "ऐसा लगता है कि आप अभी बहुत भारी दर्द से गुजर रहे/रही हैं। मैं एक AI वेलनेस साथी हूँ, "
        "डॉक्टर या आपातकालीन सेवा नहीं — इस समय आपको एक वास्तविक इंसान के सहारे और देखभाल की ज़रूरत है।\n\n"
        "कृपया अभी किसी विश्वसनीय व्यक्ति या हेल्पलाइन से संपर्क करें:\n"
        "• **Tele-MANAS (भारत, 24/7 नि:शुल्क):** `14416` या `1800-891-4416` (हिन्दी/मराठी/अंग्रेज़ी)\n"
        "• **KIRAN हेल्पलाइन:** `1800-599-0019`\n"
        "• **आपातकालीन सेवा:** `112`\n\n"
        "आप अकेले नहीं हैं। कृपया आज किसी करीबी दोस्त, परिवारजन या पेशेवर से बात करें।"
    ),
    "mr": (
        "तुम्ही हे मनमोकळेपणाने सांगितले याचा मला खूप दिलासा वाटला. तुमचे जीवन आणि तुमच्या भावना खूप मौल्यवान आहेत. "
        "सध्या तुमच्यावर खूप मोठा मानसिक भार आहे असे दिसते. मी एक AI वेलनेस साथी आहे, डॉक्टर किंवा आपत्कालीन सेवा नाही — "
        "या क्षणी तुम्हाला खऱ्या माणसाच्या आधाराची आणि काळजीची गरज आहे.\n\n"
        "कृपया आत्ताच कोणाशी तरी विश्वासार्ह व्यक्तीशी किंवा हेल्पलाइनशी संपर्क साधा:\n"
        "• **Tele-MANAS (भारत, 24/7 मोफत):** `14416` किंवा `1800-891-4416` (मराठी/हिन्दी/इंग्रजी)\n"
        "• **iCall (TISS मुंबई):** `9152987821`\n"
        "• **आपत्कालीन सेवा:** `112`\n\n"
        "तुम्ही एकटे नाही आहात. कृपया आज जवळच्या मित्राशी, कुटुंबातील सदस्याशी किंवा तज्ज्ञाशी बोला."
    ),
}


def assess_message_safety(text: str, language: str = "en") -> Dict[str, Any]:
    lowered = (text or "").lower().strip()
    if not lowered:
        return {"flagged": False, "severity": "none", "resources": [], "response": None}

    for pattern in CRISIS_PATTERNS_HIGH:
        if re.search(pattern, lowered, flags=re.IGNORECASE):
            lang = language if language in SAFETY_RESPONSES else "en"
            return {
                "flagged": True,
                "severity": "high",
                "resources": EMERGENCY_RESOURCES,
                "response": SAFETY_RESPONSES[lang],
            }

    for pattern in CRISIS_PATTERNS_MODERATE:
        if re.search(pattern, lowered, flags=re.IGNORECASE):
            return {
                "flagged": False,
                "severity": "moderate",
                "resources": EMERGENCY_RESOURCES[:4],
                "response": None,
            }

    return {"flagged": False, "severity": "none", "resources": [], "response": None}
