# backend/app/api/stats.py
import asyncio
from datetime import date, datetime, timedelta

from fastapi import APIRouter, Query

from app.db.database import db

router = APIRouter()


@router.get("/weekly")
async def get_weekly_stats(date_str: str | None = Query(default=None)):
    # Anchor 7-day window to client local date when supplied
    try:
        today_dt = date.fromisoformat(date_str) if date_str else datetime.now().date()
    except ValueError:
        today_dt = datetime.now().date()

    dates = [
        (today_dt - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(6, -1, -1)
    ]
    start_date = dates[0]

    journal_task = (
        db.client["evosan_db"]["journal_entries"]
        .aggregate(
            [
                {"$match": {"created_at": {"$gte": start_date}}},
                {"$project": {"date": {"$substr": ["$created_at", 0, 10]}, "mood": 1}},
                {"$group": {"_id": "$date", "mood": {"$avg": "$mood"}}},
            ]
        )
        .to_list(None)
    )
    habit_task = (
        db.client["evosan_db"]["habit_logs"]
        .aggregate(
            [
                {"$match": {"completed": True, "date": {"$gte": start_date}}},
                {"$group": {"_id": "$date", "count": {"$sum": 1}}},
            ]
        )
        .to_list(None)
    )

    journal_agg, habit_agg = await asyncio.gather(journal_task, habit_task)
    mood_map = {item["_id"]: round(float(item["mood"]), 1) for item in journal_agg}
    habit_counts = {item["_id"]: item["count"] for item in habit_agg}

    results = []
    for d_str in dates:
        day_name = datetime.strptime(d_str, "%Y-%m-%d").strftime("%a")
        results.append(
            {
                "date": day_name,
                "fullDate": d_str,
                "mood": mood_map.get(d_str, 0),
                "habits": habit_counts.get(d_str, 0),
            }
        )

    return results


@router.get("/summary")
async def get_daily_summary(date_str: str | None = None):
    if not date_str:
        date_str = datetime.now().strftime("%Y-%m-%d")

    try:
        anchor_dt = date.fromisoformat(date_str)
    except ValueError:
        anchor_dt = datetime.now().date()
        date_str = anchor_dt.strftime("%Y-%m-%d")

    one_year_ago = (anchor_dt - timedelta(days=365)).strftime("%Y-%m-%d")

    total_habits_task = db.client["evosan_db"]["habits"].count_documents({})
    completed_habits_task = db.client["evosan_db"]["habit_logs"].count_documents(
        {"date": date_str, "completed": True}
    )
    today_journal_task = db.client["evosan_db"]["journal_entries"].find_one(
        {"created_at": {"$regex": f"^{date_str}"}}, sort=[("created_at", -1)]
    )
    latest_journal_task = db.client["evosan_db"]["journal_entries"].find_one(
        {}, sort=[("created_at", -1)]
    )
    nutrition_task = db.client["evosan_db"]["nutrition"].find_one({"date": date_str})
    streak_dates_task = (
        db.client["evosan_db"]["habit_logs"]
        .aggregate(
            [
                {"$match": {"completed": True, "date": {"$gte": one_year_ago}}},
                {"$group": {"_id": "$date"}},
                {"$sort": {"_id": -1}},
            ]
        )
        .to_list(400)
    )

    (
        total_habits,
        completed_habits,
        today_journal,
        latest_journal,
        nutrition,
        dates_list,
    ) = await asyncio.gather(
        total_habits_task,
        completed_habits_task,
        today_journal_task,
        latest_journal_task,
        nutrition_task,
        streak_dates_task,
    )

    # Use today's recorded mood or gracefully reflect the latest captured reflection mood
    mood = (
        today_journal.get("mood", 0)
        if today_journal
        else (latest_journal.get("mood", 0) if latest_journal else 0)
    )
    water = float(nutrition.get("water_liters", 0.0)) if nutrition else 0.0

    active_dates = {doc["_id"] for doc in dates_list}
    streak = 0
    check_date = anchor_dt
    # Keep streak alive if yesterday was logged and today hasn't been logged yet
    if check_date.strftime("%Y-%m-%d") not in active_dates:
        yesterday_str = (check_date - timedelta(days=1)).strftime("%Y-%m-%d")
        if yesterday_str in active_dates:
            check_date -= timedelta(days=1)

    while check_date.strftime("%Y-%m-%d") in active_dates:
        streak += 1
        check_date -= timedelta(days=1)

    return {
        "habits_done": completed_habits,
        "total_habits": total_habits,
        "mood": mood,
        "water": water,
        "streak": streak,
    }
