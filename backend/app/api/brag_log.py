# backend/app/api/brag_log.py
import json
from datetime import datetime

from bson.objectid import ObjectId
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel

from app.db.database import db
from app.models.brag_log import BragEntry

router = APIRouter()


class SynthesizeRequest(BaseModel):
    start_date: str | None = None
    end_date: str | None = None
    category: str | None = "Regular Work"


class GitLogParseRequest(BaseModel):
    git_log: str


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_brag_entry(entry: BragEntry):
    entry_dict = entry.model_dump()
    new_entry = await db.client["evosan_db"]["brag_entries"].insert_one(entry_dict)
    return {
        "id": str(new_entry.inserted_id),
        "message": "Brag entry created successfully",
    }


@router.get("/")
async def get_brag_entries(category: str | None = None):
    query = {}
    if category:
        query["category"] = category

    entries_cursor = db.client["evosan_db"]["brag_entries"].find(query).sort("date", -1)
    entries = await entries_cursor.to_list(length=1000)

    results = []
    for entry in entries:
        results.append(
            {
                "id": str(entry["_id"]),
                "title": entry.get("title", ""),
                "description": entry.get("description", ""),
                "project_name": entry.get("project_name", ""),
                "category": entry.get("category", "Regular Work"),
                "date": entry.get("date").isoformat()
                if isinstance(entry.get("date"), datetime)
                else str(entry.get("date")),
                "impact_metrics": entry.get("impact_metrics", ""),
                "created_at": entry.get("created_at").isoformat()
                if isinstance(entry.get("created_at"), datetime)
                else str(entry.get("created_at")),
            }
        )
    return results


@router.delete("/{entry_id}")
async def delete_brag_entry(entry_id: str):
    try:
        result = await db.client["evosan_db"]["brag_entries"].delete_one(
            {"_id": ObjectId(entry_id)}
        )
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Entry not found")
        return {"message": "Brag entry deleted successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=400, detail=f"Invalid ID format or error: {str(e)}"
        ) from e


@router.post("/synthesize")
async def synthesize_appraisal(req: SynthesizeRequest):
    from groq import AsyncGroq

    from app.core.config import settings

    query = {}
    if req.category:
        query["category"] = req.category

    # Date filtering
    date_filter = {}
    if req.start_date:
        try:
            date_filter["$gte"] = datetime.fromisoformat(req.start_date)
        except ValueError:
            pass
    if req.end_date:
        try:
            date_filter["$lte"] = datetime.fromisoformat(req.end_date)
        except ValueError:
            pass

    if date_filter:
        query["date"] = date_filter

    entries_cursor = db.client["evosan_db"]["brag_entries"].find(query).sort("date", 1)
    entries = await entries_cursor.to_list(length=1000)

    if not entries:
        return {
            "synthesis": "No achievements logged in the selected scope. Please add achievements to compile your appraisal."
        }

    # Format the entries for the LLM
    logs_str = ""
    for idx, entry in enumerate(entries):
        date_str = (
            entry.get("date").strftime("%Y-%m-%d")
            if isinstance(entry.get("date"), datetime)
            else str(entry.get("date"))[:10]
        )
        metrics = entry.get("impact_metrics", "None provided")
        logs_str += f"{idx + 1}. [{date_str}] Project: {entry.get('project_name')} | Title: {entry.get('title')}\n"
        logs_str += f"   Description: {entry.get('description')}\n"
        logs_str += f"   Impact Metrics: {metrics}\n\n"

    prompt = f"""
You are the Evosan Appraisal Copilot, an elite professional performance summary synthesiser.
The user wants to generate a year-end or mid-year performance review based on the following raw log of achievements:

---
LOGGED ACHIEVEMENTS (Scope: {req.category or "All Categories"}):
{logs_str}
---

=== MISSION ===
Synthesize these achievements into a comprehensive, high-impact appraisal portfolio. You MUST generate two separate formats combined in a single output, written in a clear, assertive, and technically precise Senior/Staff Software & AI Engineer executive tone.

Provide:
1. **PART 1: General Executive Narrative (General Markdown Document)**:
   - A professional, fluid summary of the engineer's contributions, overall business impact, and strategic ownership.
   - Group achievements by project or architecture component where logical.
   - Use strong action verbs (e.g., Architected, Optimized, Consolidated, Led, Unlocked).

2. **PART 2: Structured Self-Appraisal Form**:
   - **Key Deliverables & Milestones**: Bullet points of major releases, speed improvements, database structures, or code shipping. Focus on *quantifiable metrics* where available.
   - **Technical Strengths & Competencies**: Specific architectural and programming capabilities demonstrated by these logs.
   - **Areas of Future Focus & Leadership**: Next-step opportunities, mentorship, or scaling targets to show a high-growth career trajectory.

Write this cleanly in Markdown with dividers. Ensure all metrics are highlighted and presented in bold. Keep it highly professional and ready to copy-paste.
"""

    try:
        client = AsyncGroq(api_key=settings.GROQ_API_KEY)
        completion = await client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional Executive Performance Analyst and Senior Engineering Coach.",
                },
                {"role": "user", "content": prompt},
            ],
            model="llama-3.3-70b-versatile",
            max_tokens=1500,
        )
        synthesis = completion.choices[0].message.content
        return {"synthesis": synthesis}
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"LLM Synthesis Error: {str(e)}"
        ) from e


@router.post("/parse-git")
async def parse_git_logs(req: GitLogParseRequest):
    from groq import AsyncGroq

    from app.core.config import settings

    if not req.git_log.strip():
        raise HTTPException(status_code=400, detail="Git log text is empty")

    prompt = f"""
You are a senior developer's Git Log Analyzer.
The user has pasted the following raw stdout output of a Git command (like `git log --oneline` or full `git log`):

---
{req.git_log}
---

=== MISSION ===
Analyze the commit history and extract individual achievements, features built, bugs fixed, or performance optimizations.
Construct a list of structured brag items. For each brag item, extract:
1. A concise, professional **title** (e.g. "Implemented dynamic state management for habits") instead of raw commit messages.
2. A detailed **description** explaining *what* was done and *why* it matters.
3. The **project_name** (infer from context or use a general name like "Evosan" if not obvious).
4. A **category** (classify as "Regular Work" unless it explicitly references personal blogs or side gigs).
5. An ISO timestamp **date** corresponding to the commit date (if not present, default to today's date).
6. **impact_metrics** (any metric inferred from the commits, or null).

=== OUTPUT FORMAT ===
You MUST return ONLY a valid JSON array of objects. Do not include any markdown block ticks (like ```json), introduction, or conversational filler. It must parse cleanly as a JSON array.

Example Schema:
[
  {{
    "title": "Optimized database index performance",
    "description": "Added indexes for MongoDB collections to improve search speed.",
    "project_name": "Evosan",
    "category": "Regular Work",
    "date": "2026-07-11T09:00:00",
    "impact_metrics": "Reduced query loading times"
  }}
]
"""

    try:
        client = AsyncGroq(api_key=settings.GROQ_API_KEY)
        completion = await client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a precise Git parser who outputs strictly valid JSON arrays without markdown styling.",
                },
                {"role": "user", "content": prompt},
            ],
            model="llama-3.3-70b-versatile",
            max_tokens=1000,
            temperature=0.1,
        )

        raw_content = completion.choices[0].message.content.strip()
        # Clean up any accidental markdown block formatting if the LLM outputted them anyway
        if raw_content.startswith("```"):
            # strip start
            if raw_content.startswith("```json"):
                raw_content = raw_content[7:]
            else:
                raw_content = raw_content[3:]
            # strip end
            if raw_content.endswith("```"):
                raw_content = raw_content[:-3]
            raw_content = raw_content.strip()

        # Try to parse it to ensure it is valid JSON
        parsed_json = json.loads(raw_content)
        return {"entries": parsed_json}
    except json.JSONDecodeError as jde:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to parse LLM response as JSON. Raw response: {raw_content[:200]}...",
        ) from jde
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"LLM Git Parsing Error: {str(e)}"
        ) from e
