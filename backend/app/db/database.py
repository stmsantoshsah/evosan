# backend/app/db/database.py
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import settings


class Database:
    client: AsyncIOMotorClient = None


db = Database()


async def get_database():
    if db.client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is not initialized.",
        )
    return db.client[settings.DB_NAME]


async def connect_to_mongo():
    if not settings.MONGODB_URL:
        print("WARNING: MONGODB_URL is empty. Skipping MongoDB connection.")
        return

    print("Connecting to MongoDB...")
    try:
        # SSL/TLS config is encoded directly in the URI (ssl=true or mongodb+srv://)
        # Do NOT pass conflicting tls= kwargs; let the driver parse from the URI.
        db.client = AsyncIOMotorClient(
            settings.MONGODB_URL,
            tlsAllowInvalidCertificates=True,  # Allow Atlas self-signed certs
            serverSelectionTimeoutMS=10000,
        )

        # Test the connection immediately
        await db.client.admin.command("ping")
        print("Connected to MongoDB Successfully")

        # Initialize Indexes
        evosan_db = db.client[settings.DB_NAME]

        # Users Unique Email Index
        try:
            await evosan_db["users"].create_index([("email", 1)], unique=True)
        except Exception as idx_err:
            print(f"Users email index warning: {idx_err}")

        # Habit Logs Indexes
        await evosan_db["habit_logs"].create_index([("date", -1)])
        await evosan_db["habit_logs"].create_index([("habit_id", 1), ("date", -1)])
        await evosan_db["habit_logs"].create_index([("completed", 1), ("date", -1)])

        # Journal Entries Indexes
        await evosan_db["journal_entries"].create_index([("created_at", -1)])

        # Nutrition and Workouts Indexes
        await evosan_db["nutrition"].create_index([("date", -1)])
        await evosan_db["workouts"].create_index([("date", -1)])

        print("MongoDB Indexes Initialized")

    except Exception as e:
        if db.client is not None:
            db.client.close()
            db.client = None
        print(f"CONNECTION FAILED: {e}")
        print(
            "ACTION REQUIRED: Check your MONGODB_URL, DNS/internet access, or MongoDB Atlas Network Access IP Whitelist."
        )


async def close_mongo_connection():
    if db.client:
        db.client.close()
        print("Disconnected from MongoDB")
