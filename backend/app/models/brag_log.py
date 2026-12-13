# backend/app/models/brag_log.py
from datetime import datetime

from pydantic import BaseModel, Field


class BragEntry(BaseModel):
    title: str
    description: str
    project_name: str
    category: str = Field(
        default="Regular Work", description="Regular Work vs Side Project"
    )
    date: datetime = Field(default_factory=datetime.now)
    impact_metrics: str | None = None
    created_at: datetime = Field(default_factory=datetime.now)

    class Config:
        json_schema_extra = {
            "example": {
                "title": "Optimized PostgreSQL indexes",
                "description": "Analyzed slow query logs and added compound indexes for habit retrieval queries.",
                "project_name": "Evosan",
                "category": "Regular Work",
                "date": "2026-07-11T10:00:00",
                "impact_metrics": "Reduced query response time from 350ms to 22ms (93% speedup)",
                "created_at": "2026-07-11T10:00:00",
            }
        }
