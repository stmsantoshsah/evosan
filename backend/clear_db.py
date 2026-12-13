import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import sys
import os

sys.path.append(r"d:\santosh\evosan\backend")
from app.core.config import settings

async def clear():
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    result = await client["evosan_db"]["timesheets"].delete_many({})
    print(f"Deleted {result.deleted_count} records.")

if __name__ == "__main__":
    asyncio.run(clear())
