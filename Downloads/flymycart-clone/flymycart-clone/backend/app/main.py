"""Globe Courier clone — FastAPI backend.

Run locally:  uvicorn app.main:app --reload --port 8000   (from backend/)
API docs:     http://localhost:8000/docs
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import CORS_ORIGINS
from .database import Base, SessionLocal, engine
from .routers import admin, admin_extra, admin_rows, auth, bookings, misc, seo_pages, shopza
from .seed import seed_all


# Columns that started as short VARCHARs and are now TEXT
TEXT_COLUMNS = {
    "products": {"image"},
    "seo_pages": {"seo_title", "meta_keywords", "canonical_url", "image_alt", "og_title", "twitter_title"},
}


def _migrate():
    """Add columns introduced after first deploy (create_all won't alter tables)."""
    from sqlalchemy import text
    stmts = [
        "ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER DEFAULT 0",
        "ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS handled BOOLEAN DEFAULT FALSE",
        "ALTER TABLE offers ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT ''",
        "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE",
        "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS insurance BOOLEAN NOT NULL DEFAULT FALSE",
        "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid'",
        "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'cod'",
        "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(40) NOT NULL DEFAULT ''",
        "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0",
        "ALTER TABLE seo_pages ADD COLUMN IF NOT EXISTS custom_css TEXT DEFAULT ''",
        "ALTER TABLE seo_pages ADD COLUMN IF NOT EXISTS custom_js TEXT DEFAULT ''",
    ]
    try:
        with engine.begin() as conn:
            for s in stmts:
                conn.execute(text(s))
            # Columns that were too short for real content. Only changed once.
            short = conn.execute(text(
                "SELECT table_name, column_name FROM information_schema.columns "
                "WHERE table_schema = current_schema() AND data_type = 'character varying'")).all()
            for table, column in short:
                if column in TEXT_COLUMNS.get(table, ()):
                    conn.execute(text(f"ALTER TABLE {table} ALTER COLUMN {column} TYPE TEXT"))
    except Exception:
        pass  # SQLite (tests/local): fresh tables already have the columns


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Create tables (SQLite locally / Neon Postgres in production) + seed data.
    # For bigger schema changes later, switch to Alembic migrations.
    Base.metadata.create_all(bind=engine)
    _migrate()
    with SessionLocal() as db:
        seed_all(db)
    yield


app = FastAPI(title="Globe Courier Clone API", version="1.0.0", lifespan=lifespan)

@app.middleware("http")
async def server_errors_as_json(request: Request, call_next):
    """Keep this above CORSMiddleware: otherwise a crash reaches the browser
    without CORS headers and looks like a CORS problem."""
    try:
        return await call_next(request)
    except Exception:
        logging.getLogger("uvicorn.error").exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "Server error. Please try again."}, status_code=500)


app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)
app.include_router(admin_extra.router)
app.include_router(admin_rows.router)
app.include_router(admin_rows.public)
app.include_router(auth.router)
app.include_router(bookings.router)
app.include_router(shopza.router)
app.include_router(misc.router)
app.include_router(seo_pages.router)


@app.get("/")
def root():
    return {"service": "Globe Courier Clone API", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health")
def health():
    return {"status": "ok"}
