"""Globe Courier clone — FastAPI backend.

Run locally:  uvicorn app.main:app --reload --port 8000   (from backend/)
API docs:     http://localhost:8000/docs
"""
import logging
import os
import re
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import InterfaceError, OperationalError, TimeoutError as PoolTimeout

from .config import CORS_ORIGINS
from . import database, setup_db
from .routers import admin, admin_extra, admin_rows, auth, bookings, chat, misc, seo_pages, shopza


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # On Vercel the tables are checked at the first database use instead, so the server itself always starts.
    if not os.getenv("VERCEL"):
        setup_db.ready()
    yield


app = FastAPI(title="Globe Courier Clone API", version="1.0.0", lifespan=lifespan)

@app.middleware("http")
async def server_errors_as_json(request: Request, call_next):
    """Keep this above CORSMiddleware: otherwise a crash reaches the browser
    without CORS headers and looks like a CORS problem."""
    try:
        return await call_next(request)
    except (OperationalError, InterfaceError, PoolTimeout):
        logging.getLogger("uvicorn.error").exception("Database not answering on %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "The database is not answering. Please try again in a moment."}, status_code=503)
    except Exception:
        logging.getLogger("uvicorn.error").exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "Server error. Please try again."}, status_code=500)


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    max_age=7200,
)

app.include_router(admin.router)
app.include_router(admin_extra.router)
app.include_router(admin_rows.router)
app.include_router(admin_rows.public)
app.include_router(auth.router)
app.include_router(bookings.router)
app.include_router(chat.router)
app.include_router(shopza.router)
app.include_router(misc.router)
app.include_router(seo_pages.router)


@app.get("/")
def root():
    return {"service": "Globe Courier Clone API", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health")
def health(db: bool = False):
    """?db=1 also measures the database, without showing any address or password."""
    out = {"status": "ok", "region": os.getenv("VERCEL_REGION", "local")}
    if db:
        place = re.search(r"\.([a-z]+-[a-z]+-\d+)\.", database.engine.url.host or "")
        out["database_region"] = place[1] if place else "unknown"
        try:
            start = time.perf_counter()
            with database.engine.connect() as conn:
                out["connect_ms"] = round((time.perf_counter() - start) * 1000)
                start = time.perf_counter()
                conn.execute(text("SELECT 1"))
                out["query_ms"] = round((time.perf_counter() - start) * 1000)
        except Exception as e:
            reason = str(e).lower()
            known = {"quota": "The database plan's limit is used up", "password": "The database password was refused", "timeout": "The database did not answer in time",
                     "too many": "Too many connections", "resolve": "The database address was not found", "refused": "The database refused the connection"}
            out |= {"status": "database problem", "reason": next((v for k, v in known.items() if k in reason), type(e).__name__)}
    return out
