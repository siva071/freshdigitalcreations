"""Vercel FastAPI entrypoint (framework preset detects this file)."""
from app.main import app
from app.database import Base, SessionLocal, engine
from app.seed import seed_all

try:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_all(db)
except Exception:
    pass

__all__ = ["app"]
