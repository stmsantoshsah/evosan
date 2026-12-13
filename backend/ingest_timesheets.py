import asyncio
import json

# Make sure to set your Groq API Key here or load from env
import os
from datetime import datetime

import pandas as pd
from dotenv import load_dotenv
from groq import AsyncGroq
from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import settings

load_dotenv()
GROQ_API_KEY = os.getenv("GROQ_API_KEY")


async def ingest_sheet_by_sheet():
    print("Connecting to MongoDB...")
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    db = client["evosan_db"]
    collection = db["timesheets"]

    # Optional: Clear existing records before starting fresh
    # await collection.delete_many({})
    # print("Cleared existing records.")

    file_path = r"D:\santosh\timesheets\Santosh Timesheet.xlsx"
    print(f"Reading Excel file: {file_path}")

    dfs = pd.read_excel(file_path, sheet_name=None)

    groq_client = AsyncGroq(api_key=GROQ_API_KEY)

    last_valid_project = "Power dental studio"
    last_valid_date = datetime.now().strftime("%Y-%m-%d")

    # Define the order of sheets to process if needed, or just process all
    # We will process them in the order they appear in the workbook
    total_inserted = 0

    for sheet_name, sheet_df in dfs.items():
        print(f"\n--- Processing Sheet: {sheet_name} ---")
        sheet_df = sheet_df.dropna(how="all")
        if sheet_df.empty:
            print("Sheet is empty. Skipping.")
            continue

        headers = list(sheet_df.columns)
        sample_data = sheet_df.head(2).to_dict(orient="records")

        prompt = f"""
You are a Smart Data Mapper.
I have an Excel sheet named '{sheet_name}' with the following headers: {headers}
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
        completion = await groq_client.chat.completions.create(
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

        try:
            mapping = json.loads(raw_content)
            print(f"AI Mapping for {sheet_name}: {mapping}")
        except Exception:
            print(f"Failed to parse AI response for {sheet_name}: {raw_content}")
            continue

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

        records = []
        for _index, row in sheet_df.iterrows():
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

            import re

            row_text_upper = " ".join(
                [str(v) for v in row.values if not pd.isna(v)]
            ).upper()

            if re.search(r"\bSA-\d+", row_text_upper):
                project_val = "Spend-agent-handoff"
            elif re.search(r"\bPDS-\d+", row_text_upper):
                project_val = "Power dental studio"

            match = re.search(r"Project:\s*\[(.*?)\]", str(task_val), re.IGNORECASE)
            if not match:
                desc_val = get_mapped_val(row, "description", "")
                match = re.search(r"Project:\s*\[(.*?)\]", str(desc_val), re.IGNORECASE)

            if match:
                extracted_proj = match.group(1).strip()
                if extracted_proj.lower() == "capture411":
                    project_val = "Capture-411"
                else:
                    project_val = extracted_proj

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

            if is_off_day:
                task_val = "Weekly Off"
                duration_val = "00:00:00"
                status_val = "Completed"

            # Default to Regular Work if running via script
            work_type = "Regular Work"

            record = {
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
                "created_at": datetime.now(),
            }
            records.append(record)

        if records:
            await collection.insert_many(records)
            print(f"Inserted {len(records)} records for {sheet_name}")
            total_inserted += len(records)

    print(f"\n✅ Finished! Successfully ingested {total_inserted} total records.")


if __name__ == "__main__":
    asyncio.run(ingest_sheet_by_sheet())
