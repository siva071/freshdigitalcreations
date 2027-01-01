"""SQLAlchemy engine + session. SQLite locally, PostgreSQL (Neon) in production."""
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from .config import DATABASE_URL

if DATABASE_URL.startswith("sqlite"):
    options = {"connect_args": {"check_same_thread": False}}
else:
    # Fail after a few seconds instead of hanging. No server-side prepared statements: Neon's pooled address shares connections.
    options = {"connect_args": {"connect_timeout": 10, "prepare_threshold": None}, "pool_size": 5, "max_overflow": 5,
               "pool_timeout": 10, "pool_recycle": 240, "pool_use_lifo": True}
engine = create_engine(DATABASE_URL, pool_pre_ping=True, **options)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """FastAPI dependency: one DB session per request."""
    from .setup_db import ready
    ready()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
