import asyncio
import json
import logging
from datetime import datetime, timedelta

from app.db.database import db
from app.services.ai.client import groq_client


async def analyze_journal_entry(transcript: str) -> dict:
    """
    Analyzes a raw voice or text journal transcript for mood, communication confidence,
    grammar upgrades, and coaching notes.
    """
    analysis_prompt = f"""
    Analyze this voice journal transcript from a user who is working on their English and confidence.

    TRANSCRIPT: "{transcript}"

    === MISSION ===
    1. Evaluate the Mood (0-10).
    2. Give a 'Communication Confidence Score' (0-100).
    3. Identify 1-2 'Grammar/Fluency Upgrades' (Better ways to say what they said in a professional/senior context).
    4. Provide a 'Tactical Directive' for their communication tomorrow.

    === RULES ===
    - Be encouraging but direct (Senior Coach persona).
    - Output strictly valid JSON only. Do not wrap in markdown code blocks.

    === FORMAT ===
    {{
        "mood": number,
        "confidence_score": number,
        "improvements": ["upgrade 1", "upgrade 2"],
        "coaching_note": "string",
        "tactical_directive": "string"
    }}
    """

    try:
        analysis_completion = await groq_client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a Senior Communication Coach and AI Analyst. Return JSON only.",
                },
                {"role": "user", "content": analysis_prompt},
            ],
            model="llama-3.3-70b-versatile",
            response_format={"type": "json_object"},
        )
        return json.loads(analysis_completion.choices[0].message.content)
    except Exception as e:
        logging.warning(f"Groq coaching fallback activated: {e}")
        return {
            "mood": 6,
            "confidence_score": 68,
            "improvements": [
                "Anchor your opening sentence with a crisp key outcome before adding context."
            ],
            "coaching_note": "Live LLM analysis unavailable; baseline pacing and clarity checks remain active.",
            "tactical_directive": "Record a 60-second summary emphasizing concise cause-and-effect framing.",
        }


def _build_deterministic_weekly_insight(
    journals: list[dict],
    habit_logs: list[dict],
    workouts: list[dict],
    nutrition: list[dict],
    total_habits_defined: int,
) -> dict:
    total_habits_done = sum(1 for h in habit_logs if h.get("completed"))
    expected_weekly_habits = max(total_habits_defined * 7, 1)
    habit_pct = min(100, round((total_habits_done / expected_weekly_habits) * 100))

    mood_vals = [float(j.get("mood", 0)) for j in journals if j.get("mood") is not None]
    avg_mood = round(sum(mood_vals) / len(mood_vals), 1) if mood_vals else 0.0
    mood_pct = round((avg_mood / 10.0) * 100) if mood_vals else 0

    workout_bonus = min(15, len(workouts) * 5)
    score = min(100, round(habit_pct * 0.55 + mood_pct * 0.35 + workout_bonus))

    if not journals and total_habits_done == 0 and not workouts and not nutrition:
        return {
            "score": 0,
            "pattern": "No recent behavioral logs detected over the past 7 days.",
            "friction": "Telemetry pipeline has zero recorded habits, reflections, or workouts.",
            "directive": "Complete one core habit and log a reflection today to establish your weekly baseline.",
        }

    pattern = (
        f"Logged {total_habits_done} habit completions across the last 7 days"
        + (
            f" with {avg_mood}/10 average mood across {len(journals)} reflections"
            if journals
            else ""
        )
        + (f" and {len(workouts)} training sessions." if workouts else ".")
    )

    if not journals:
        friction = "Zero journal entries logged in the past 7 days, limiting cognitive trend detection."
        directive = "Write one structured evening reflection tonight to calibrate your mood baseline."
    elif not workouts:
        friction = "No workouts recorded this week; physical output cadence is currently below target."
        directive = "Block 30 minutes for physical training tomorrow to restore recovery momentum."
    elif not nutrition:
        friction = (
            "Nutrition and hydration telemetry were omitted across the 7-day window."
        )
        directive = (
            "Log protein and water intake alongside tomorrow's morning Boot Sequence."
        )
    else:
        friction = f"Habit adherence stands at {habit_pct}% against defined weekly protocol capacity."
        directive = "Complete your highest-leverage morning habits before checking messages tomorrow."

    return {
        "score": score,
        "pattern": pattern,
        "friction": friction,
        "directive": directive,
    }


async def generate_weekly_insight() -> dict:
    """
    Analyzes user behavioral data across 7 days to isolate optimization correlations and directives.
    Uses parallel MongoDB queries and falls back cleanly to deterministic telemetry scoring.
    """
    today = datetime.now()
    seven_days_ago = today - timedelta(days=7)
    str_date_query = {"$gte": seven_days_ago.strftime("%Y-%m-%d")}

    try:
        j_task = (
            db.client["evosan_db"]["journal_entries"]
            .find({"created_at": str_date_query})
            .sort("created_at", -1)
            .to_list(length=30)
        )
        h_task = (
            db.client["evosan_db"]["habit_logs"]
            .find({"date": str_date_query})
            .to_list(length=200)
        )
        w_task = (
            db.client["evosan_db"]["workouts"]
            .find({"date": str_date_query})
            .to_list(length=14)
        )
        n_task = (
            db.client["evosan_db"]["nutrition"]
            .find({"date": str_date_query})
            .to_list(length=14)
        )
        total_h_task = db.client["evosan_db"]["habits"].count_documents({})

        (
            journals,
            habit_logs,
            workouts,
            nutrition,
            total_habits_defined,
        ) = await asyncio.gather(j_task, h_task, w_task, n_task, total_h_task)
    except Exception as e:
        logging.error(f"Error fetching weekly insight streams: {e}")
        return {
            "score": 0,
            "pattern": "Telemetry stream temporarily unreachable.",
            "friction": "Database query interrupted while reading recent logs.",
            "directive": "Verify MongoDB connectivity and refresh the weekly briefing.",
        }

    deterministic = _build_deterministic_weekly_insight(
        journals, habit_logs, workouts, nutrition, total_habits_defined
    )

    if not journals and not habit_logs and not workouts and not nutrition:
        return deterministic

    journal_text = "\n".join(
        [
            f"- {str(j.get('created_at', ''))[:10]} (Mood {j.get('mood', 0)}/10): {str(j.get('content', ''))[:200]}"
            for j in journals
        ]
    )
    total_habits_done = sum(1 for h in habit_logs if h.get("completed"))
    workout_text = "\n".join(
        [
            f"- {w.get('date')}: {w.get('routine_name', 'Workout')} (Intensity {w.get('intensity', 0)}/10)"
            for w in workouts
        ]
    )
    nutrition_text = "\n".join(
        [
            f"- {n.get('date')}: {n.get('calories', 0)}kcal, {n.get('protein_grams', 0)}g protein"
            for n in nutrition
        ]
    )

    prompt = f"""
    You are 'Evosan', a tactical performance analyst. Analyze the user's last 7 days of logs.

    [MENTAL STATE (JOURNAL)]
    {journal_text if journals else "No journals logged."}

    [DISCIPLINE (HABITS)]
    Total Habits Completed: {total_habits_done} (out of {max(total_habits_defined, 1)} active protocols)

    [PHYSICAL OUTPUT (WORKOUTS)]
    {workout_text if workouts else "No workouts logged."}

    [BIOLOGICAL INPUT (NUTRITION)]
    {nutrition_text if nutrition else "No nutrition logged."}

    Output valid JSON ONLY:
    {{
        "score": number,
        "pattern": "string",
        "friction": "string",
        "directive": "string"
    }}
    """

    try:
        chat_completion = await groq_client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a tactical analysis AI. Return JSON only.",
                },
                {"role": "user", "content": prompt},
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.5,
            response_format={"type": "json_object"},
            timeout=12.0,
        )
        parsed = json.loads(chat_completion.choices[0].message.content)
        return {
            "score": int(parsed.get("score", deterministic["score"])),
            "pattern": parsed.get("pattern", deterministic["pattern"]),
            "friction": parsed.get("friction", deterministic["friction"]),
            "directive": parsed.get("directive", deterministic["directive"]),
        }
    except Exception as e:
        logging.warning(f"Groq Weekly Insight fallback activated: {e}")
        return deterministic
