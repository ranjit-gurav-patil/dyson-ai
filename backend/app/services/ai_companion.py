"""
Free, open-source AI companion engine for MindBloom AI.

Provider priority (when AI_PROVIDER=auto):
  1. Local Ollama instance (e.g. llama3.2:3b, mistral, gemma2)
  2. Free Hugging Face Inference API (only if user supplies HF_API_TOKEN)
  3. Built-in MindBloom Empathetic Local Engine (zero external cost, always available,
     supports English, Hindi, and Marathi with context-aware, non-diagnostic replies).
"""

from __future__ import annotations

import logging
import random
from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.config import get_settings

logger = logging.getLogger("mindbloom.ai")

SYSTEM_PROMPT = (
    "You are MindBloom AI, a warm, calm, empathetic emotional wellness companion. "
    "You support people dealing with stress, overthinking, loneliness, low confidence, "
    "demotivation, and everyday emotional challenges. "
    "Rules:\n"
    "- Never diagnose medical or psychiatric conditions, prescribe medication, or claim to replace a therapist or doctor.\n"
    "- Validate feelings gently before offering 1-2 practical, grounded suggestions (breathing, journaling, tiny step).\n"
    "- Keep responses warm, concise (2-4 short paragraphs max), clear, and emotionally welcoming.\n"
    "- Respect the user's preferred language (English, Hindi, or Marathi).\n"
    "- Naturally weave in approved user memories only when genuinely relevant and comforting."
)


async def get_ai_status() -> Dict[str, Any]:
    settings = get_settings()
    ollama_available = False
    ollama_models: List[str] = []

    try:
        async with httpx.AsyncClient(timeout=1.5) as client:
            resp = await client.get(f"{settings.OLLAMA_BASE_URL.rstrip('/')}/api/tags")
            if resp.status_code == 200:
                ollama_available = True
                data = resp.json()
                ollama_models = [m.get("name", "") for m in data.get("models", []) if m.get("name")]
    except Exception:
        ollama_available = False

    hf_configured = bool((settings.HF_API_TOKEN or "").strip())

    active = "local"
    if settings.AI_PROVIDER == "ollama" and ollama_available:
        active = "ollama"
    elif settings.AI_PROVIDER == "huggingface" and hf_configured:
        active = "huggingface"
    elif settings.AI_PROVIDER == "auto":
        if ollama_available:
            active = "ollama"
        elif hf_configured:
            active = "huggingface"
        else:
            active = "local"

    return {
        "configured_mode": settings.AI_PROVIDER,
        "active_provider": active,
        "ollama_available": ollama_available,
        "ollama_models": ollama_models,
        "ollama_target_model": settings.OLLAMA_MODEL,
        "huggingface_configured": hf_configured,
        "local_engine_ready": True,
        "paid_apis_used": False,
    }


def _build_context_block(
    user_name: str,
    memories: List[Dict[str, Any]],
    recent_mood: Optional[Dict[str, Any]],
    onboarding: Optional[Dict[str, Any]],
    language: str,
) -> str:
    lines = [f"User first name: {user_name.split(' ')[0] if user_name else 'friend'}"]
    lang_map = {"en": "English", "hi": "Hindi (Devanagari)", "mr": "Marathi (Devanagari)"}
    lines.append(f"Respond in: {lang_map.get(language, 'English')}")

    if onboarding:
        goals = onboarding.get("primary_goals") or []
        if goals:
            lines.append(f"Wellness goals: {', '.join(goals[:5])}")
        style = onboarding.get("support_style")
        if style:
            lines.append(f"Preferred support style: {style}")

    if recent_mood:
        lines.append(
            f"Latest mood check-in: {recent_mood.get('mood_label', 'okay')} "
            f"(score {recent_mood.get('mood_score', 3)}/5)"
        )

    if memories:
        mem_text = "; ".join(m.get("content", "") for m in memories[:8] if m.get("content"))
        if mem_text:
            lines.append(f"User-approved personal context: {mem_text}")

    return "\n".join(lines)


async def _call_ollama(
    messages: List[Dict[str, str]],
    context_block: str,
) -> Optional[str]:
    settings = get_settings()
    base = settings.OLLAMA_BASE_URL.rstrip("/")
    model = settings.OLLAMA_MODEL

    payload_messages = [
        {"role": "system", "content": f"{SYSTEM_PROMPT}\n\nContext:\n{context_block}"},
        *messages[-12:],
    ]

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                f"{base}/api/chat",
                json={
                    "model": model,
                    "messages": payload_messages,
                    "stream": False,
                    "options": {"temperature": 0.7, "num_predict": 420},
                },
            )
            if resp.status_code == 200:
                content = (resp.json().get("message") or {}).get("content", "").strip()
                if content:
                    return content
    except Exception as exc:
        logger.debug("Ollama unavailable: %s", exc)
    return None


async def _call_huggingface(
    messages: List[Dict[str, str]],
    context_block: str,
) -> Optional[str]:
    settings = get_settings()
    token = (settings.HF_API_TOKEN or "").strip()
    if not token:
        return None

    transcript = "\n".join(
        f"{'User' if m['role'] == 'user' else 'MindBloom'}: {m['content']}"
        for m in messages[-8:]
    )
    prompt = f"{SYSTEM_PROMPT}\n\nContext:\n{context_block}\n\n{transcript}\nMindBloom:"

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                f"https://api-inference.huggingface.co/models/{settings.HF_MODEL}",
                headers={"Authorization": f"Bearer {token}"},
                json={
                    "inputs": prompt,
                    "parameters": {"max_new_tokens": 300, "temperature": 0.7, "return_full_text": False},
                },
            )
            if resp.status_code == 200:
                data = resp.json()
                if isinstance(data, list) and data and data[0].get("generated_text"):
                    return str(data[0]["generated_text"]).strip()
    except Exception as exc:
        logger.debug("HuggingFace inference unavailable: %s", exc)
    return None


def _detect_topic(text: str) -> str:
    lower = text.lower()
    topics = {
        "stress": ["stress", "overwhelm", "pressure", "burnout", "tension", "exhausted", "तणाव", "तनाव", "थक"],
        "overthinking": ["overthink", "racing", "loop", "spiral", "can't stop thinking", "worry", "worried", "anxious", "anxiety", "विचार", "चिंता", "काळजी"],
        "loneliness": ["lonely", "alone", "isolated", "no one", "miss someone", "disconnected", "अकेला", "अकेली", "एकटे", "एकटं"],
        "confidence": ["confidence", "insecure", "doubt", "not good enough", "failure", "imposter", "आत्मविश्वास", "अपयश"],
        "motivation": ["motivat", "procrastinat", "lazy", "stuck", "unmotivated", "tired of trying", "प्रेरणा", "कंटाळा", "मन नहीं"],
        "sleep": ["sleep", "insomnia", "awake", "night", "rest", "झोप", "नींद"],
        "gratitude": ["grateful", "thankful", "happy", "proud", "better", "good day", "आभारी", "खुश", "छान"],
        "work_study": ["work", "boss", "exam", "study", "job", "career", "deadline", "काम", "परीक्षा", "नोकरी"],
        "relationship": ["friend", "family", "partner", "breakup", "fight", "relationship", "नाते", "रिश्ता", "भांडण"],
        "greeting": ["hi", "hello", "hey", "namaste", "namaskar", "good morning", "good evening", "नमस्कार", "नमस्ते"],
    }
    for topic, words in topics.items():
        if any(w in lower for w in words):
            return topic
    return "general"


def _local_empathetic_reply(
    user_message: str,
    user_name: str,
    memories: List[Dict[str, Any]],
    recent_mood: Optional[Dict[str, Any]],
    language: str,
) -> Tuple[str, List[str]]:
    first_name = (user_name or "friend").split(" ")[0]
    topic = _detect_topic(user_message)
    mem_hint = ""
    if memories:
        chosen = memories[0].get("content", "")
        if chosen and topic in ("stress", "motivation", "overthinking", "confidence", "general"):
            if language == "hi":
                mem_hint = f"\n\nआपकी पहले साझा की गई बात याद रखते हुए (*\"{chosen}\"*), आप अपने लक्ष्य के लिए धीरे-धीरे कदम बढ़ा सकते/सकती हैं।"
            elif language == "mr":
                mem_hint = f"\n\nतुम्ही आधी शेअर केलेली गोष्ट लक्षात घेता (*\"{chosen}\"*), आपण आज त्यादृष्टीने एक लहानसे पाऊल उचलू शकतो."
            else:
                mem_hint = f"\n\nKeeping in mind something you asked me to remember (*\"{chosen}\"*), we can take a small step aligned with what matters to you."

    if language == "hi":
        hi_map = {
            "greeting": (
                f"नमस्ते {first_name}! 🌿 आपसे बात करके बहुत अच्छा लगा। आज आपका मन कैसा महसूस कर रहा है — हल्का, थका हुआ, या कुछ ज़्यादा सोच रहा है?",
                ["अपना आज का मूड साझा करें", "2 मिनट की शांत साँस लें", "छोटी सी कृतज्ञता लिखें"],
            ),
            "stress": (
                f"{first_name}, यह बिल्कुल स्वाभाविक है कि जब एक साथ बहुत कुछ चल रहा हो तो मन पर दबाव महसूस हो। पहले खुद को दोष देना बंद करें — आप जितना हो सकता है, कर रहे/रही हैं।\n\n"
                "अभी एक छोटा अभ्यास करें: 4 सेकंड तक धीरे से साँस अंदर लें, 4 सेकंड रोकें, और 6 सेकंड में बाहर छोड़ें। फिर केवल **एक छोटा काम** चुनें जो अगले 10 मिनट में हो सके।",
                ["4-7-8 ब्रीदिंग एक्सरसाइज खोलें", "आज की सबसे बड़ी चिंता लिखें", "10 मिनट का ब्रेक लें"],
            ),
            "overthinking": (
                f"जब विचार एक ही लूप में घूमते रहते हैं, तो बहुत थकान हो सकती है, {first_name}। याद रखें: हर विचार एक तथ्य नहीं होता।\n\n"
                "एक कागज़ या जर्नल में दो लाइनें लिखें: *\"मेरे नियंत्रण में क्या है?\"* और *\"मेरे नियंत्रण से बाहर क्या है?\"* — इससे मन को थोड़ी स्पष्टता मिलती है।",
                ["जर्नल में विचार उतारें", "5-4-3-2-1 ग्राउंडिंग करें", "छोटी पहेली खेलकर ध्यान बदलें"],
            ),
            "loneliness": (
                f"{first_name}, अकेलापन बहुत भारी लग सकता है — और यह स्वीकार करना हिम्मत की बात है। आप यहाँ हैं, और आपकी भावनाएँ पूरी तरह मायने रखती हैं।\n\n"
                "आज किसी एक परिचित को सिर्फ़ एक छोटा संदेश भेजें — जैसे *\"हाय, आज आपकी याद आई, कैसे हो?\"* — छोटे जुड़ाव भी दिल को गर्माहट देते हैं।",
                ["मेंटर डायरेक्टरी देखें", "एक करीबी को छोटा मैसेज करें", "कृतज्ञता डायरी लिखें"],
            ),
            "motivation": (
                f"जब प्रेरणा कम होती है, तो सबसे पहले बड़ा लक्ष्य नहीं, बल्कि **2 मिनट का नियम** काम आता है, {first_name}।\n\n"
                "खुद से कहें कि आप बस 2 मिनट शुरुआत करेंगे/करेंगी — जैसे किताब का एक पेज खोलना, या 5 मिनट टहलना। अक्सर शुरुआत के बाद ऊर्जा अपने आप आती है।",
                ["एक आसान डेली हैबिट जोड़ें", "7-दिन का रिसेट प्रोग्राम शुरू करें", "अपनी आज की एक छोटी जीत लिखें"],
            ),
        }
        base, chips = hi_map.get(
            topic,
            (
                f"{first_name}, अपनी बात मेरे साथ साझा करने के लिए धन्यवाद। मैं ध्यान से सुन रहा हूँ। अभी जो आप महसूस कर रहे/रही हैं, उसमें सबसे भारी हिस्सा क्या लग रहा है?\n\n"
                "अगर चाहें तो हम इसे छोटे-छोटे हिस्सों में बाँटकर आराम से समझ सकते हैं।",
                ["मेरी भावना को विस्तार से समझें", "शांत होने का उपाय बताएं", "आज का छोटा कदम सुझाएं"],
            ),
        )
        return base + mem_hint, chips

    if language == "mr":
        mr_map = {
            "greeting": (
                f"नमस्कार {first_name}! 🌿 तुम्हाला इथे पाहून खूप छान वाटले. आज तुमचे मन कसे आहे — शांत, थकलेले, की थोडे विचारांत हरवलेले?",
                ["आजचा मूड सांगा", "2 मिनिटे शांत श्वास घ्या", "आजची एक चांगली गोष्ट लिहा"],
            ),
            "stress": (
                f"{first_name}, एकाच वेळी खूप जबाबदाऱ्या असतील तेव्हा ताण येणे पूर्णपणे नैसर्गिक आहे. स्वतःवर जास्त कठोर होऊ नका.\n\n"
                "चला एक छोटासा विराम घेऊया: 4 सेकंद शांतपणे श्वास आत घ्या, 4 सेकंद थांबा आणि 6 सेकंदात हळू बाहेर सोडा. त्यानंतर आजच्या यादीतील फक्त **एक छोटे काम** निवडा.",
                ["4-7-8 ब्रीदिंग सुरू करा", "ताणाचे कारण जर्नलमध्ये लिहा", "10 मिनिटांचा ब्रेक घ्या"],
            ),
            "overthinking": (
                f"जेव्हा एकाच विचारांचे चक्र सुरू राहते, तेव्हा मन खूप थकून जाते, {first_name}. लक्षात ठेवा: प्रत्येक विचार सत्य नसतो.\n\n"
                "दोन साध्या याद्या करून पहा: *\"माझ्या हातात काय आहे?\"* आणि *\"माझ्या हातात काय नाही?\"* — यामुळे मनाला खूप हलके वाटते.",
                ["मनातील विचार जर्नलमध्ये लिहा", "मेमरी पझल खेळून लक्ष वळवा", "शांत श्वसन व्यायाम करा"],
            ),
            "loneliness": (
                f"{first_name}, एकटेपणाची भावना खूप जड असू शकते. तुम्ही इथे मनमोकळेपणाने बोललात हे खूप छान आहे.\n\n"
                "आज एखाद्या जुन्या मित्राला किंवा जवळच्या व्यक्तीला फक्त एक साधा मेसेज पाठवून पहा — *\"नमस्कार, आज आठवण आली, कसे आहात?\"* लहान संवादही मनाला आधार देतो.",
                ["मेंटर डायरेक्टरी पहा", "कृतज्ञता जर्नल लिहा", "जवळच्या व्यक्तीशी संवाद साधा"],
            ),
            "motivation": (
                f"जेव्हा उत्साह कमी असतो, तेव्हा मोठ्या लक्ष्याऐवजी फक्त **२ मिनिटांचा नियम** वापरून पहा, {first_name}.\n\n"
                "फक्त २ मिनिटे सुरुवात करा — एक पान वाचा, किंवा ५ मिनिटे चाला. अनेकदा सुरुवात केल्यावर ऊर्जा आपोआप येते.",
                ["नवीन लहान सवय जोडा", "7-दिवसांचा प्रोग्राम पहा", "आजचे छोटे यश साजरे करा"],
            ),
        }
        base, chips = mr_map.get(
            topic,
            (
                f"{first_name}, तुम्ही माझ्याशी हे शेअर केले त्याबद्दल धन्यवाद. मी तुमचे बोलणे शांतपणे ऐकत आहे. आत्ताच्या क्षणी तुम्हाला सर्वात जास्त कशाची काळजी किंवा भार वाटतो आहे?\n\n"
                "तुम्हाला हवे असल्यास आपण मिळून त्यातून एक सोपा आणि शांत मार्ग शोधू शकतो.",
                ["मला थोडा शांत उपाय हवा आहे", "माझे विचार समजून घ्या", "आजसाठी एक छोटे पाऊल सुचवा"],
            ),
        )
        return base + mem_hint, chips

    # English (default)
    en_map = {
        "greeting": (
            f"Hi {first_name}, I'm really glad you stopped by. 🌿 How is your mind feeling right now — light, a bit busy, or carrying something heavy? Take your time, there's no rush here.",
            ["I'm feeling a bit stressed", "My mind won't stop overthinking", "Guide me through a 1-minute reset"],
        ),
        "stress": (
            f"It makes complete sense to feel stretched when a lot is pressing in at once, {first_name}. You don't have to solve everything in this moment.\n\n"
            "Try resetting your nervous system for just 30 seconds: inhale gently for **4 seconds**, pause, then exhale slowly for **6 seconds** (making the exhale longer signals safety to your body). After that, what is the *single smallest task* that would give you a tiny bit of relief today?",
            ["Try the breathing pacer", "Help me prioritize one small task", "Write this out in my journal"],
        ),
        "overthinking": (
            f"Exhausting, isn't it, when your thoughts replay the same loop? {first_name}, try reminding yourself gently: *\"This is a thought my mind is generating to protect me — it isn't necessarily a fact or a prediction.\"*\n\n"
            "A calming way to untangle it is the **2-column check**:\n"
            "1. What is one piece inside my control today?\n"
            "2. What can I gently park until tomorrow?",
            ["Walk me through a thought reframe", "Try the 5-4-3-2-1 grounding tool", "Play a calming memory puzzle"],
        ),
        "loneliness": (
            f"Thank you for trusting me with that, {first_name}. Feeling disconnected or lonely can hurt quietly, and you're definitely not weak for feeling it — humans are wired for warmth and belonging.\n\n"
            "If it feels doable today, you don't need a deep conversation to start. Even a small ripple — sending *\"Thinking of you, hope your week's going okay\"* to someone kind, or connecting with a peer mentor here — can gently break the isolation.",
            ["Draft a gentle check-in text", "Browse supportive mentors", "Do a short gratitude reflection"],
        ),
        "confidence": (
            f"Self-doubt has a loud voice, especially when you care about doing well, {first_name}. Try noticing whether you're judging your whole self based on one hard moment or comparison.\n\n"
            "Quick anchor: name **two things** you've handled before that once scared you, even something small. That evidence is real — and you carried that strength into today too.",
            ["Help me list my quiet strengths", "Reframe my inner critic", "Start the Confidence 7-day program"],
        ),
        "motivation": (
            f"Low motivation usually isn't laziness — it's often tired energy, unclear next steps, or quiet overwhelm, {first_name}.\n\n"
            "Instead of waiting to feel inspired, try shrinking the first step to **2 minutes**: open the file, drink a glass of water, stretch your shoulders, or put on your shoes for a 5-minute walk. Gentle momentum builds motivation more reliably than pressure.",
            ["Break my task into tiny steps", "Add a low-effort daily habit", "Give me a calming pep talk"],
        ),
        "sleep": (
            f"Rest can feel strangely elusive when your brain finally gets quiet at night, {first_name}. A soft wind-down buffer — dimming screens 30–45 minutes before bed and jotting tomorrow's worries onto paper — helps tell your mind it's allowed to clock out.\n\n"
            "Would you like to try a gentle 4-7-8 breathing rhythm or jot a quick brain dump before sleeping?",
            ["Try 4-7-8 sleep breathing", "Track my sleep in Insights", "Help me create a wind-down ritual"],
        ),
        "gratitude": (
            f"I love hearing that brightness in your message, {first_name}. ✨ Pausing for even 20 seconds to really savor a good moment helps your brain register safety and joy instead of skipping straight to the next worry.\n\n"
            "What made that moment stand out for you? Saving it in your Mood Journal or Gratitude Jar lets you revisit it on tougher days.",
            ["Add this to my Gratitude Jar", "Log my mood check-in", "Set a positive intention for tomorrow"],
        ),
        "work_study": (
            f"Work and study pressure can blur straight into your personal peace if there's no clear boundary, {first_name}. Let's separate *what's urgent right now* from *everything else buzzing in the background*.\n\n"
            "Pick one 25-minute focus sprint, followed by a real 5-minute screen-free break (water, window light, shoulders down). Want to tell me what's sitting heaviest on your plate?",
            ["Break my deadline into steps", "Set a focus & break plan", "Take a 2-minute decompression breath"],
        ),
        "relationship": (
            f"Relationships carry so much meaning, which is why friction or distance can stir up such deep feelings, {first_name}. You're allowed to feel hurt or confused *and* take space before responding.\n\n"
            "When you're ready to express yourself, a calm structure is: *\"When [situation] happened, I felt [emotion], and what would help me right now is [need].\"* Would you like to practice phrasing your thoughts together?",
            ["Help me phrase how I feel", "Sort out my emotions first", "Explore boundary-setting tips"],
        ),
    }

    default_options = [
        (
            f"I hear you, {first_name}, and I'm glad you put that into words. Sometimes just getting feelings out of your head and into the open softens their weight.\n\n"
            "If you feel comfortable sharing a bit more: what part of this is draining you the most right now, and what kind of support would feel nicest — just listening, reframing, or one tiny practical step?",
            ["Just listen & reflect back", "Suggest one tiny practical step", "Guide a calming exercise"],
        ),
        (
            f"Thank you for sharing openly with me, {first_name}. Even small moments of honest reflection are real acts of self-care.\n\n"
            "Let's slow it down together. On a scale of 1 to 10, how intense does this feel right now — and what's one gentle thing that usually steadies you when things feel like this?",
            ["Help me calm down right now", "Write a short journal reflection", "Check my 7-day wellness plan"],
        ),
    ]

    if topic in en_map:
        base, chips = en_map[topic]
    else:
        base, chips = random.choice(default_options)

    if recent_mood and recent_mood.get("mood_score", 3) <= 2 and topic == "general":
        base += "\n\nI also noticed your recent mood check-in felt pretty low — please be extra gentle with yourself today."

    return base + mem_hint, chips


async def generate_companion_reply(
    user_message: str,
    conversation_history: List[Dict[str, str]],
    user_name: str,
    memories: List[Dict[str, Any]],
    recent_mood: Optional[Dict[str, Any]],
    onboarding: Optional[Dict[str, Any]],
    language: str = "en",
) -> Dict[str, Any]:
    settings = get_settings()
    context_block = _build_context_block(user_name, memories, recent_mood, onboarding, language)

    history = list(conversation_history)
    if not history or history[-1].get("content") != user_message:
        history.append({"role": "user", "content": user_message})

    text: Optional[str] = None
    provider = "local"

    if settings.AI_PROVIDER in ("auto", "ollama"):
        text = await _call_ollama(history, context_block)
        if text:
            provider = f"ollama ({settings.OLLAMA_MODEL})"

    if not text and settings.AI_PROVIDER in ("auto", "huggingface"):
        text = await _call_huggingface(history, context_block)
        if text:
            provider = f"huggingface ({settings.HF_MODEL})"

    suggestions: List[str] = []
    if not text:
        text, suggestions = _local_empathetic_reply(
            user_message=user_message,
            user_name=user_name,
            memories=memories,
            recent_mood=recent_mood,
            language=language,
        )
        provider = "mindbloom-local-engine"

    return {
        "reply": text,
        "provider": provider,
        "suggestions": suggestions,
    }
