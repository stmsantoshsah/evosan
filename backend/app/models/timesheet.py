# backend/app/models/timesheet.py
from datetime import datetime

from pydantic import BaseModel, Field


class TimesheetRecord(BaseModel):
    date: str = Field(..., description="ISO format date string (YYYY-MM-DD)")
    year: int = Field(..., description="Year of the record")
    month: int = Field(..., description="Month of the record")
    day: int = Field(..., description="Day of the record")
    project: str = Field(default="Unassigned", description="Project or Week identifier")
    task: str = Field(..., description="Task Name or Category")
    status: str = Field(default="Completed", description="Status of the task")
    work_type: str = Field(
        default="Regular Work",
        description="Type of work (Regular Work or Additional Effort)",
    )
    duration: str = Field(
        default="00:00:00", description="Duration spent (e.g. 03:10:00)"
    )
    description: str = Field(default="", description="Detailed work done")
    blockers: str = Field(default="", description="Blockers or notes")
    created_at: datetime = Field(default_factory=datetime.now)

    class Config:
        json_schema_extra = {
            "example": {
                "date": "2026-06-05",
                "year": 2026,
                "month": 6,
                "day": 5,
                "project": "W1.4",
                "task": "Modularize backend",
                "status": "In Progress",
                "duration": "03:10:00",
                "description": "1. Scaffolded the new NestJS backend codebase...",
                "blockers": "None",
                "created_at": "2026-07-11T10:00:00",
            }
        }
