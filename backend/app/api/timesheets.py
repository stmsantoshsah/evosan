# backend/app/api/timesheets.py
import io
import json
from datetime import datetime

import pandas as pd
from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel

from app.core.config import settings
from app.db.database import db
from app.models.timesheet import TimesheetRecord

router = APIRouter()


class BulkSaveRequest(BaseModel):
    records: list[TimesheetRecord]


@router.get("/")
async def get_timesheets(
    year: int | None = None,
    month: int | None = None,
    project: str | None = None,
    work_type: str | None = None,
):
    query = {}
    if year:
        query["year"] = year
    if month:
        query["month"] = month
    if project:
        query["project"] = {"$regex": project, "$options": "i"}
    if work_type:
        query["work_type"] = work_type

    cursor = db.client["evosan_db"]["timesheets"].find(query).sort("date", -1)
    entries = await cursor.to_list(length=1000)

    results = []
    for entry in entries:
        results.append(
            {
                "id": str(entry["_id"]),
                "date": entry.get("date"),
                "year": entry.get("year"),
                "month": entry.get("month"),
                "day": entry.get("day"),
                "project": entry.get("project", ""),
                "task": entry.get("task", ""),
                "status": entry.get("status", ""),
                "work_type": entry.get("work_type", "Regular Work"),
                "duration": entry.get("duration", ""),
                "description": entry.get("description", ""),
                "blockers": entry.get("blockers", ""),
                "created_at": entry.get("created_at").isoformat()
                if isinstance(entry.get("created_at"), datetime)
                else str(entry.get("created_at")),
            }
        )
    return results


@router.post("/bulk-save", status_code=status.HTTP_201_CREATED)
async def bulk_save_timesheets(req: BulkSaveRequest):
    if not req.records:
        return {"message": "No records to save."}

    docs = [record.model_dump() for record in req.records]
    result = await db.client["evosan_db"]["timesheets"].insert_many(docs)
    return {
        "inserted_count": len(result.inserted_ids),
        "message": "Successfully saved to database",
    }


@router.post("/upload/parse")
async def parse_uploaded_file(
    file: UploadFile = File(...), work_type: str = Form("Regular Work")
):
    if not file.filename.endswith((".csv", ".xlsx", ".xls")):
        raise HTTPException(
            status_code=400, detail="Only CSV and Excel files are supported"
        )

    try:
        contents = await file.read()

        # Parse using pandas
        if file.filename.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
            df = df.dropna(how="all")
            df_groups = [
                {
                    "cols": tuple(df.columns.tolist()),
                    "dfs": [df],
                    "sample": df.head(2).to_dict(orient="records"),
                }
            ]
        else:
            dfs = pd.read_excel(io.BytesIO(contents), sheet_name=None)
            df_groups = []
            for _sheet_name, sheet_df in dfs.items():
                sheet_df = sheet_df.dropna(how="all")
                if sheet_df.empty:
                    continue
                cols = tuple(sheet_df.columns.tolist())
                found_group = False
                for group in df_groups:
                    if group["cols"] == cols:
                        group["dfs"].append(sheet_df)
                        found_group = True
                        break
                if not found_group:
                    df_groups.append(
                        {
                            "cols": cols,
                            "dfs": [sheet_df],
                            "sample": sheet_df.head(2).to_dict(orient="records"),
                        }
                    )

        from groq import AsyncGroq

        client = AsyncGroq(api_key=settings.GROQ_API_KEY)
        records = []
        last_valid_date = datetime.now().strftime("%Y-%m-%d")

        last_valid_project = "Power dental studio"

        for group in df_groups:
            headers = list(group["cols"])
            sample_data = group["sample"]

            prompt = f"""
You are a Smart Data Mapper.
I have an Excel/CSV file with the following headers: {headers}
Here are 2 sample rows:
{sample_data}

Map these Excel headers to my system schema fields:
['date', 'project', 'task', 'status', 'duration', 'description', 'blockers']

Return ONLY a JSON object where the keys are MY schema fields and the values are the EXACT header names.
CRITICAL INSTRUCTIONS:
1. If there is an explicit 'Project' column, map 'project' to it (e.g. "project": "Project"). If there is NO explicit 'Project' column, do NOT map 'project' to a random column. Instead, return a default string prefixed exactly with "DEFAULT: " (e.g. "project": "DEFAULT: Power dental studio").
2. If the user's data contains an 'Area' column and a 'Description' column, usually 'Area' is the short task title, and 'Description' is the long details. Map 'task' to the short title ('Area' or 'Task ID' if Area is missing) and 'description' to the long details.
3. If you provide a default value, you MUST prefix it exactly with "DEFAULT: " so I know it's not a column name.
4. If you can't guess, set its value to null.
Do NOT include markdown block ticks, return ONLY the raw JSON object.

Example:
{{
  "date": "Date",
  "project": "Project",
  "task": "Area",
  "status": "Status",
  "duration": "Hours",
  "description": "Details",
  "blockers": "Blockers"
}}
"""
            completion = await client.chat.completions.create(
                messages=[
                    {
                        "role": "system",
                        "content": "You are a precise data mapper who outputs strictly valid JSON objects.",
                    },
                    {"role": "user", "content": prompt},
                ],
                model="llama-3.3-70b-versatile",
                max_tokens=1000,
                temperature=0.0,
            )
            raw_content = completion.choices[0].message.content.strip()
            if raw_content.startswith("```"):
                if raw_content.startswith("```json"):
                    raw_content = raw_content[7:]
                else:
                    raw_content = raw_content[3:]
                if raw_content.endswith("```"):
                    raw_content = raw_content[:-3]
                raw_content = raw_content.strip()

            mapping = json.loads(raw_content)
            group_df = pd.concat(group["dfs"], ignore_index=True)

            def get_mapped_val(row, field, default_fallback="", field_map=mapping):
                mapping_val = field_map.get(field)
                if not mapping_val:
                    return default_fallback
                if str(mapping_val).startswith("DEFAULT: "):
                    return str(mapping_val).replace("DEFAULT: ", "").strip()
                val = row.get(mapping_val)
                if pd.isna(val):
                    return default_fallback
                return str(val)

            for _index, row in group_df.iterrows():
                # Smart detection for full-day leaves / weekly off
                row_text = " ".join(
                    [str(v).lower() for v in row.values if not pd.isna(v)]
                ).replace("-", " ")
                is_off_day = (
                    "weekly off" in row_text
                    or "leave" in row_text
                    or "holiday" in row_text
                    or "sunday" in row_text
                    or "week off" in row_text
                )

                # Check if this row actually has any meaningful content
                has_content = False
                for field in ["task", "project", "description"]:
                    mapping_val = mapping.get(field)
                    if mapping_val and not str(mapping_val).startswith("DEFAULT: "):
                        val = row.get(mapping_val)
                        if not pd.isna(val) and str(val).strip().lower() not in [
                            "",
                            "nan",
                            "none",
                        ]:
                            has_content = True
                            break

                if not has_content and not is_off_day:
                    continue

                raw_date = get_mapped_val(row, "date", None)
                if not raw_date or str(raw_date).strip().lower() in [
                    "nan",
                    "nat",
                    "none",
                    "",
                ]:
                    date_val = last_valid_date
                else:
                    try:
                        parsed_dt = pd.to_datetime(raw_date)
                        if pd.isna(parsed_dt):
                            date_val = last_valid_date
                        else:
                            date_val = parsed_dt.strftime("%Y-%m-%d")
                            last_valid_date = date_val
                    except Exception:
                        date_val = last_valid_date

                try:
                    dt = datetime.strptime(date_val, "%Y-%m-%d")
                    year, month, day = dt.year, dt.month, dt.day
                except Exception:
                    now = datetime.now()
                    year, month, day = now.year, now.month, now.day
                    date_val = now.strftime("%Y-%m-%d")

                duration_val = get_mapped_val(row, "duration", "00:00:00")
                if duration_val == "nan" or not duration_val:
                    duration_val = "00:00:00"
                if "0 days" in duration_val:
                    duration_val = duration_val.replace("0 days ", "")

                # Project mapping
                project_val = get_mapped_val(row, "project", "")

                # Task Fallback Logic
                task_val = get_mapped_val(row, "task", "")
                if not task_val or task_val.lower() in [
                    "unknown task",
                    "unknown",
                    "null",
                    "none",
                ]:
                    desc_val = get_mapped_val(row, "description", "")
                    if desc_val and desc_val.lower() not in ["nan", "none"]:
                        task_val = desc_val
                    else:
                        task_val = "Unknown Task"

                # Extract Project using strict business rules
                import re

                row_text_upper = " ".join(
                    [str(v) for v in row.values if not pd.isna(v)]
                ).upper()

                # Rule 1 & 2: Task ID prefixes anywhere in the row
                if re.search(r"\bSA-\d+", row_text_upper):
                    project_val = "Spend-agent-handoff"
                elif re.search(r"\bPDS-\d+", row_text_upper):
                    project_val = "Power dental studio"

                # Rule 3: Explicit Project Tag
                match = re.search(r"Project:\s*\[(.*?)\]", str(task_val), re.IGNORECASE)
                if not match:
                    desc_val = get_mapped_val(row, "description", "")
                    match = re.search(
                        r"Project:\s*\[(.*?)\]", str(desc_val), re.IGNORECASE
                    )

                if match:
                    extracted_proj = match.group(1).strip()
                    if extracted_proj.lower() == "capture411":
                        project_val = "Capture-411"
                    else:
                        project_val = extracted_proj

                # Project Forward-Filling logic
                if not project_val or project_val.lower() in [
                    "unassigned",
                    "unknown",
                    "unknown project",
                    "project not found",
                    "null",
                    "none",
                ]:
                    project_val = last_valid_project
                else:
                    last_valid_project = project_val

                status_val = get_mapped_val(row, "status", "Completed")

                # Override for off days
                if is_off_day:
                    task_val = "Weekly Off"
                    duration_val = "00:00:00"
                    status_val = "Completed"

                records.append(
                    {
                        "date": date_val,
                        "year": year,
                        "month": month,
                        "day": day,
                        "project": project_val,
                        "task": task_val,
                        "status": status_val,
                        "work_type": work_type,
                        "duration": duration_val,
                        "description": get_mapped_val(row, "description", ""),
                        "blockers": get_mapped_val(row, "blockers", ""),
                    }
                )

        return {"records": records}

    except json.JSONDecodeError as jde:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to parse LLM response as JSON. Response: {raw_content[:200]}...",
        ) from jde
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"File parsing error: {str(e)}"
        ) from e
