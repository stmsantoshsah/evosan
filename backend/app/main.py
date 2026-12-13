# backend\app\main.py

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError

from app.api.auth import router as auth_router

# IMPORT THE NEW ROUTER
from app.api.brag_log import router as brag_router
from app.api.chat_api import router as chat_router
from app.api.correlations import router as correlations_router
from app.api.data import router as data_router
from app.api.habits import router as habits_router
from app.api.health import router as health_router
from app.api.insights import router as insights_router
from app.api.journal import router as journal_router
from app.api.parse import router as parse_router
from app.api.stats import router as stats_router
from app.api.timesheets import router as timesheets_router
from app.api.voice import router as voice_router
from app.db.database import close_mongo_connection, connect_to_mongo
from app.db.supabase_db import supabase_db

# Lifespan events replace the old startup/shutdown events


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await connect_to_mongo()
    await supabase_db.connect()
    yield
    await close_mongo_connection()
    await supabase_db.close()


app = FastAPI(title="Evosan API", lifespan=lifespan)


@app.exception_handler(PyMongoError)
async def pymongo_exception_handler(_request: Request, exc: PyMongoError):
    print(f"MongoDB runtime error: {exc}")
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Database connection unavailable. Check MONGODB_URL, internet/DNS, or Atlas IP whitelist."
        },
    )


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# REGISTER THE ROUTER
app.include_router(journal_router, prefix="/journal", tags=["Journal"])
app.include_router(brag_router, prefix="/brag-log", tags=["Brag Log"])
app.include_router(timesheets_router, prefix="/timesheets", tags=["Timesheets"])
app.include_router(habits_router, prefix="/habits", tags=["Habits"])
app.include_router(insights_router, prefix="/insights", tags=["Insights"])
app.include_router(health_router, prefix="/health", tags=["Health"])
app.include_router(stats_router, prefix="/stats", tags=["Stats"])
app.include_router(auth_router, prefix="/auth", tags=["Auth"])
app.include_router(parse_router, prefix="/parse", tags=["Parse"])
app.include_router(correlations_router, prefix="/correlations", tags=["Correlations"])
app.include_router(data_router, prefix="/data", tags=["Data"])
app.include_router(voice_router, prefix="/voice", tags=["Voice"])
app.include_router(chat_router, prefix="/chat", tags=["Chat"])


@app.get("/")
def read_root():
    return {"message": "Welcome to Evosan API", "status": "System Operational"}
