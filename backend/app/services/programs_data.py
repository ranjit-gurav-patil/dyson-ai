"""Curated 7-day and 30-day wellness programs for MindBloom AI."""

from __future__ import annotations

from typing import Any, Dict, List


def _build_30_day_days(theme: str, focus_tasks: List[str]) -> List[Dict[str, Any]]:
    days = []
    phase_names = [
        (1, 7, "Ground & Notice"),
        (8, 14, "Release & Reframe"),
        (15, 22, "Build Gentle Momentum"),
        (23, 30, "Sustain & Bloom"),
    ]
    for d in range(1, 31):
        phase = next(p[2] for p in phase_names if p[0] <= d <= p[1])
        task = focus_tasks[(d - 1) % len(focus_tasks)]
        days.append(
            {
                "day": d,
                "phase": phase,
                "title": f"Day {d}: {phase}",
                "practice": task,
                "duration_minutes": 8 if d % 3 else 12,
                "reflection_prompt": f"What felt a little lighter or clearer after practicing '{theme}' today?",
            }
        )
    return days


WELLNESS_PROGRAMS: List[Dict[str, Any]] = [
    {
        "id": "calm-reset-7",
        "title": "7-Day Calm Reset",
        "subtitle": "Ease daily stress and quiet racing thoughts with gentle 10-minute rituals.",
        "duration_days": 7,
        "category": "stress",
        "difficulty": "Beginner",
        "daily_minutes": 10,
        "accent": "sage",
        "tags": ["Stress Relief", "Breathing", "Overthinking"],
        "days": [
            {
                "day": 1,
                "phase": "Pause",
                "title": "Name Your Current Weather",
                "practice": "Check in with your mood and take 5 slow 4-4-6 breaths.",
                "duration_minutes": 6,
                "reflection_prompt": "If your mind were weather right now, what would it be?",
            },
            {
                "day": 2,
                "phase": "Ground",
                "title": "5-4-3-2-1 Sensory Anchor",
                "practice": "Notice 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.",
                "duration_minutes": 8,
                "reflection_prompt": "Which sense helped bring you back to the present fastest?",
            },
            {
                "day": 3,
                "phase": "Unplug",
                "title": "Soft Screen Boundary",
                "practice": "Spend the first 20 minutes after waking without scrolling social media.",
                "duration_minutes": 10,
                "reflection_prompt": "How did your morning pace feel without immediate notifications?",
            },
            {
                "day": 4,
                "phase": "Reframe",
                "title": "Control vs. Release List",
                "practice": "Write 2 things within your control today and 2 worries you can park.",
                "duration_minutes": 10,
                "reflection_prompt": "What lifted off your shoulders when you put it on paper?",
            },
            {
                "day": 5,
                "phase": "Move",
                "title": "Mindful 10-Minute Walk",
                "practice": "Walk slowly without headphones, noticing your footsteps and breath.",
                "duration_minutes": 10,
                "reflection_prompt": "Did your thoughts speed up or soften as you walked?",
            },
            {
                "day": 6,
                "phase": "Kindness",
                "title": "Speak Like a Friend",
                "practice": "Write one gentle message you'd give a friend facing your exact week.",
                "duration_minutes": 8,
                "reflection_prompt": "How does it feel to offer that same tone to yourself?",
            },
            {
                "day": 7,
                "phase": "Reflect",
                "title": "Carry One Habit Forward",
                "practice": "Review your mood logs and celebrate completing 7 calmer days.",
                "duration_minutes": 10,
                "reflection_prompt": "Which single practice from this week do you want to keep?",
            },
        ],
    },
    {
        "id": "overthinking-detox-7",
        "title": "7-Day Quiet the Overthinking",
        "subtitle": "Untangle repetitive worry loops using journaling and cognitive reframing.",
        "duration_days": 7,
        "category": "overthinking",
        "difficulty": "Beginner",
        "daily_minutes": 10,
        "accent": "lavender",
        "tags": ["Overthinking", "Clarity", "Journaling"],
        "days": [
            {
                "day": 1,
                "phase": "Spot",
                "title": "Catch the Thought Loop",
                "practice": "Write down your loudest recurring thought verbatim, then label it 'a worry, not a fact.'",
                "duration_minutes": 8,
                "reflection_prompt": "When does this loop usually show up most strongly?",
            },
            {
                "day": 2,
                "phase": "Contain",
                "title": "10-Minute Worry Window",
                "practice": "Schedule a 10-minute afternoon window to write worries so they don't chase you all night.",
                "duration_minutes": 10,
                "reflection_prompt": "What happened when you postponed a worry until your window?",
            },
            {
                "day": 3,
                "phase": "Evidence",
                "title": "Test the Worst-Case Story",
                "practice": "Ask: What's the worst case, the best case, and the most realistic outcome?",
                "duration_minutes": 10,
                "reflection_prompt": "How different is the realistic outcome from your first fear?",
            },
            {
                "day": 4,
                "phase": "Body",
                "title": "Drop From Head to Body",
                "practice": "Do 3 rounds of Box Breathing (4-4-4-4) and unclench your jaw and shoulders.",
                "duration_minutes": 8,
                "reflection_prompt": "Where in your body were you holding tension?",
            },
            {
                "day": 5,
                "phase": "Action",
                "title": "One Tiny Imperfect Step",
                "practice": "Choose one task you've over-planned and work on it imperfectly for 10 minutes.",
                "duration_minutes": 10,
                "reflection_prompt": "Did taking action quiet the noise faster than thinking?",
            },
            {
                "day": 6,
                "phase": "Play",
                "title": "Mindful Focus Reset",
                "practice": "Play one round of the Memory Match or Focus Sequence puzzle to gently redirect attention.",
                "duration_minutes": 8,
                "reflection_prompt": "How did shifting focus change your stress level?",
            },
            {
                "day": 7,
                "phase": "Anchor",
                "title": "Your Clarity Playbook",
                "practice": "Save your favorite grounding cue inside your AI Companion's approved memory.",
                "duration_minutes": 10,
                "reflection_prompt": "What phrase helps you pause overthinking best?",
            },
        ],
    },
    {
        "id": "self-growth-30",
        "title": "30-Day MindBloom Renewal",
        "subtitle": "Build lasting emotional resilience, better sleep, confidence, and joyful habits.",
        "duration_days": 30,
        "category": "growth",
        "difficulty": "All Levels",
        "daily_minutes": 12,
        "accent": "terracotta",
        "tags": ["Resilience", "Habits", "Confidence", "Sleep"],
        "days": _build_30_day_days(
            "emotional renewal",
            [
                "Start the day with 3 deep breaths and 1 glass of water before checking your phone.",
                "Write down 3 small things you genuinely appreciated today in your Gratitude Jar.",
                "Take a 15-minute screen-free walk or stretch and notice 3 calm details around you.",
                "Check in with your AI Companion about one emotion you felt strongly today.",
                "Send a kind, simple message to a friend, family member, or colleague.",
                "Begin winding down 30 minutes earlier tonight with dim lighting and no news.",
                "Review your week's mood chart with curiosity instead of judgment.",
                "Practice the 4-7-8 breathing rhythm for 3 minutes when energy dips.",
                "Celebrate one imperfect step forward instead of waiting for perfection.",
                "Spend 10 minutes on a calming puzzle or hobby purely for enjoyment.",
            ],
        ),
    },
    {
        "id": "sleep-confidence-30",
        "title": "30-Day Rest, Energy & Confidence",
        "subtitle": "A gentle month of restorative sleep routines, healthy movement, and self-trust.",
        "duration_days": 30,
        "category": "sleep",
        "difficulty": "All Levels",
        "daily_minutes": 10,
        "accent": "ocean",
        "tags": ["Sleep", "Energy", "Self-Confidence"],
        "days": _build_30_day_days(
            "rest and self-trust",
            [
                "Step into natural morning sunlight for 5 minutes within an hour of waking.",
                "Write one promise to yourself today that takes under 10 minutes — and keep it.",
                "Track your sleep duration and notice how it relates to today's mood.",
                "Silence non-essential app notifications for 2 focused afternoon hours.",
                "Write down 2 quiet strengths that helped you get through a hard moment.",
                "Try a 2-minute body scan relaxation right before turning off the lights.",
                "Set a gentle digital sunset: park your phone away from your pillow tonight.",
                "Move your body kindly for 15 minutes — walking, yoga, stretching, or dancing.",
            ],
        ),
    },
]


def get_program_by_id(program_id: str) -> Dict[str, Any] | None:
    return next((p for p in WELLNESS_PROGRAMS if p["id"] == program_id), None)
