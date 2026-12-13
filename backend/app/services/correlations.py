import asyncio
import json
import logging
import os
import time
from datetime import datetime, timedelta

from groq import AsyncGroq

from app.db.database import db


class CorrelationService:
    """Computes behavioral correlations with batched DB reads, TTL caching, and deterministic fallback."""

    def __init__(self):
        self.client: AsyncGroq | None = None
        self._cache: dict[tuple[int, str], tuple[float, dict]] = {}
        self._cache_ttl_seconds = 180

    def _get_client(self) -> AsyncGroq | None:
        if self.client is not None:
            return self.client

        from dotenv import load_dotenv

        load_dotenv()
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            logging.warning(
                "GROQ_API_KEY not found; using deterministic telemetry correlations."
            )
            return None

        self.client = AsyncGroq(api_key=api_key)
        return self.client

    @staticmethod
    def _build_deterministic_analysis(
        journals: list[dict],
        habit_logs: list[dict],
        workouts: list[dict],
        total_habits: int,
        days: int,
    ) -> dict:
        completed_count = len(habit_logs)
        avg_mood = (
            round(sum(float(j.get("mood", 0)) for j in journals) / len(journals), 1)
            if journals
            else None
        )
        workout_mins = sum(int(w.get("duration_mins", 0) or 0) for w in workouts)

        if not journals and not habit_logs and not workouts:
            return {
                "neural_analysis": {
                    "friction": "No behavioral logs captured in this lookback window.",
                    "flow": "Telemetry baseline is waiting for your first check-in.",
                    "directive": "Check off one habit or log a quick reflection to start trend mapping.",
                },
                "insights": [
                    "Log daily habits or reflections to activate correlation signals."
                ],
                "source": "telemetry_engine",
            }

        # Friction calculation
        if not journals:
            friction = (
                f"{completed_count} habit check-ins recorded over {days}d, "
                "but zero journal mood entries restrict emotional pattern detection."
            )
        elif avg_mood is not None and avg_mood < 6.0:
            friction = (
                f"Average mood ({avg_mood}/10 across {len(journals)} logs) shows cognitive drag "
                f"across {completed_count} completed habit check-ins."
            )
        elif not workouts:
            friction = (
                f"No workouts logged in the past {days} days despite {completed_count} "
                "habit completions."
            )
        else:
            expected_cap = max(total_habits * min(days, 7), 1)
            recent_rate = min(100, round((completed_count / expected_cap) * 100))
            friction = (
                f"Baseline adherence across tracked routines sits around {recent_rate}% "
                "with minor gaps on high-load days."
            )

        # Flow trigger calculation
        if workouts and avg_mood is not None:
            flow = (
                f"{len(workouts)} training sessions ({workout_mins}m total) paired with "
                f"{avg_mood}/10 average mood correlate with stronger execution."
            )
        elif completed_count > 0:
            flow = (
                f"{completed_count} completed habit executions over {days}d "
                "demonstrate reliable daily loop momentum."
            )
        else:
            flow = (
                f"Active self-reflection cadence ({len(journals)} journal logs, "
                f"mean mood {avg_mood}/10)."
            )

        # Directive calculation
        if not journals:
            directive = (
                "Log one 60-second evening reflection today so mood triggers can sync."
            )
        elif not workouts:
            directive = "Schedule a 30-minute physical movement block to elevate baseline energy."
        elif total_habits > 0 and completed_count < total_habits:
            directive = (
                "Lock in your morning Boot Sequence habits before starting deep work."
            )
        else:
            directive = "Protect peak focus blocks tomorrow and capture a short end-of-day note."

        return {
            "neural_analysis": {
                "friction": friction,
                "flow": flow,
                "directive": directive,
            },
            "insights": [
                f"Friction: {friction}",
                f"Flow: {flow}",
                f"Directive: {directive}",
            ],
            "source": "telemetry_engine",
        }

    async def get_correlation_data(self, days: int = 30) -> dict:
        safe_days = max(1, min(days, 365))
        end_date = datetime.now()
        start_date = end_date - timedelta(days=safe_days - 1)
        start_str = start_date.strftime("%Y-%m-%d")

        # 1. Batch all reads in parallel (eliminates 3*N N+1 queries)
        journals_task = (
            db.client["evosan_db"]["journal_entries"]
            .find({"created_at": {"$gte": start_str}})
            .sort("created_at", -1)
            .to_list(length=100)
        )
        habits_logs_task = (
            db.client["evosan_db"]["habit_logs"]
            .find({"date": {"$gte": start_str}, "completed": True})
            .to_list(length=500)
        )
        workouts_task = (
            db.client["evosan_db"]["workouts"]
            .find({"date": {"$gte": start_str}})
            .to_list(length=100)
        )
        total_habits_task = db.client["evosan_db"]["habits"].count_documents({})

        journals, habit_logs, workouts, total_habits = await asyncio.gather(
            journals_task, habits_logs_task, workouts_task, total_habits_task
        )

        # 2. Compute deterministic baseline immediately
        fallback_payload = self._build_deterministic_analysis(
            journals, habit_logs, workouts, total_habits, safe_days
        )

        if not journals and not habit_logs and not workouts:
            return fallback_payload

        fingerprint = (
            f"{len(journals)}:{len(habit_logs)}:{len(workouts)}:{total_habits}"
        )
        cache_key = (safe_days, fingerprint)
        cached = self._cache.get(cache_key)
        if cached and (time.monotonic() - cached[0]) < self._cache_ttl_seconds:
            return cached[1]

        client = self._get_client()
        if client is None:
            return fallback_payload

        # Group batched logs by date for concise LLM prompt context
        by_date: dict[str, list[str]] = {}
        for j in journals[:30]:
            d = str(j.get("created_at", ""))[:10]
            if d:
                by_date.setdefault(d, []).append(
                    f"Mood {j.get('mood')}/10: {str(j.get('content', ''))[:180]}"
                )
        for w in workouts[:30]:
            d = str(w.get("date", ""))[:10]
            if d:
                by_date.setdefault(d, []).append(
                    f"Workout: {w.get('routine_name', 'Session')} ({w.get('duration_mins', 0)}m)"
                )
        habit_counts_by_day: dict[str, int] = {}
        for h in habit_logs:
            d = str(h.get("date", ""))[:10]
            if d:
                habit_counts_by_day[d] = habit_counts_by_day.get(d, 0) + 1
        for d, cnt in habit_counts_by_day.items():
            by_date.setdefault(d, []).append(f"Habits Completed: {cnt}")

        context_lines = []
        for d in sorted(by_date.keys(), reverse=True)[:14]:
            context_lines.append(f"Date: {d}\n" + "\n".join(by_date[d]))
        context_text = "\n\n".join(context_lines)

        system_prompt = (
            "Analyze these recent daily logs. Identify:\n"
            "1. 'friction': concise root cause of missed habits, low energy, or friction.\n"
            "2. 'flow': concise trigger of high mood or strong consistency.\n"
            "3. 'directive': one concrete, actionable directive for tomorrow.\n"
            'Output valid JSON ONLY: { "friction": string, "flow": string, "directive": string }'
        )

        try:
            completion = await client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": context_text},
                ],
                model="llama-3.3-70b-versatile",
                response_format={"type": "json_object"},
                timeout=12.0,
            )

            content = completion.choices[0].message.content or "{}"
            analysis = json.loads(content)

            payload = {
                "neural_analysis": {
                    "friction": analysis.get(
                        "friction", fallback_payload["neural_analysis"]["friction"]
                    ),
                    "flow": analysis.get(
                        "flow", fallback_payload["neural_analysis"]["flow"]
                    ),
                    "directive": analysis.get(
                        "directive", fallback_payload["neural_analysis"]["directive"]
                    ),
                },
                "insights": [
                    f"Friction: {analysis.get('friction')}",
                    f"Flow: {analysis.get('flow')}",
                    f"Directive: {analysis.get('directive')}",
                ],
                "source": "ai",
            }
            self._cache[cache_key] = (time.monotonic(), payload)
            return payload

        except Exception as e:
            logging.warning(f"Groq correlation fallback activated: {e}")
            self._cache[cache_key] = (time.monotonic(), fallback_payload)
            return fallback_payload


correlation_service = CorrelationService()
