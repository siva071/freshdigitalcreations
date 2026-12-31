"""Vercel FastAPI entrypoint (framework preset detects this file)."""
from app.main import _migrate, app
from app.database import Base, SessionLocal, engine
from app.seed import seed_all

try:
    Base.metadata.create_all(bind=engine)
    _migrate()
    with SessionLocal() as db:
        seed_all(db)
except Exception:
    pass

__all__ = ["app"]
