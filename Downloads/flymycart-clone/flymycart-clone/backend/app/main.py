"""FlyMyCart clone — FastAPI backend.

Run locally:  uvicorn app.main:app --reload --port 8000   (from backend/)
API docs:     http://localhost:8000/docs
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import CORS_ORIGINS
from .database import Base, SessionLocal, engine
from .routers import admin, auth, bookings, misc, seo_pages, shopza
from .seed import seed_all


def _migrate():
    """Add columns introduced after first deploy (create_all won't alter tables)."""
    from sqlalchemy import text
    stmts = [
        "ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER DEFAULT 0",
        "ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS handled BOOLEAN DEFAULT FALSE",
        "ALTER TABLE offers ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT ''",
        "ALTER TABLE seo_pages ADD COLUMN IF NOT EXISTS custom_css TEXT DEFAULT ''",
        "ALTER TABLE seo_pages ADD COLUMN IF NOT EXISTS custom_js TEXT DEFAULT ''",
    ]
    try:
        with engine.begin() as conn:
            for s in stmts:
                conn.execute(text(s))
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


app = FastAPI(title="FlyMyCart Clone API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)
app.include_router(auth.router)
app.include_router(bookings.router)
app.include_router(shopza.router)
app.include_router(misc.router)
app.include_router(seo_pages.router)


@app.get("/")
def root():
    return {"service": "FlyMyCart Clone API", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health")
def health():
    return {"status": "ok"}
