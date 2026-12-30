"""Vercel serverless entrypoint for the FlyMyCart FastAPI backend."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app  # noqa: E402
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.seed import seed_all  # noqa: E402

# Serverless: make sure tables + seed exist even if lifespan hooks don't run.
try:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_all(db)
except Exception:
    pass

__all__ = ["app"]
