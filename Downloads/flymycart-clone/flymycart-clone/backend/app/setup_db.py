"""Creates and updates the tables. Runs once per release, not every time the server wakes up.

On Vercel the server starts often, and several copies can start together. Changing tables at every start made
those copies wait for each other, so the website stopped answering. Now a start only reads one marker.
"""
import hashlib
import logging
import threading
import time

from sqlalchemy import func, select, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import Session

from . import database
from .config import ADMIN_EMAIL, ADMIN_PASSWORD
from .database import Base
from .models import Offer, Product, Setting
from .seed import seed_admin, seed_samples, seed_shop

KEY = "schema_version"
# Columns added after the first release (create_all does not change existing tables)
CHANGES = (
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER DEFAULT 0",
    "ALTER TABLE enquiries ADD COLUMN IF NOT EXISTS handled BOOLEAN DEFAULT FALSE",
    "ALTER TABLE offers ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT ''",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS insurance BOOLEAN NOT NULL DEFAULT FALSE",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'unpaid'",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'cod'",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(40) NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS sender_name VARCHAR(120) NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS receiver_phone VARCHAR(20) NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS notes TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS quoted_rate INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS gst_percent DOUBLE PRECISION NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS gst INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS wallet_paid INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS price_was INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN IF NOT EXISTS document_name VARCHAR(160) NOT NULL DEFAULT ''",
    "ALTER TABLE seo_pages ADD COLUMN IF NOT EXISTS custom_css TEXT DEFAULT ''",
    "ALTER TABLE seo_pages ADD COLUMN IF NOT EXISTS custom_js TEXT DEFAULT ''",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS category VARCHAR(120) NOT NULL DEFAULT ''",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS unit VARCHAR(40) NOT NULL DEFAULT ''",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS sample BOOLEAN NOT NULL DEFAULT FALSE",
    "ALTER TABLE products ADD COLUMN IF NOT EXISTS weight_kg DOUBLE PRECISION NOT NULL DEFAULT 0",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS goods INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS discount INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(40) NOT NULL DEFAULT ''",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS shipping INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS shipping_method VARCHAR(160) NOT NULL DEFAULT ''",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS handling INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS address TEXT NOT NULL DEFAULT ''",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS events TEXT NOT NULL DEFAULT '[]'",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS gateway_order VARCHAR(60) NOT NULL DEFAULT ''",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS payment_ref VARCHAR(80) NOT NULL DEFAULT ''",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS wallet_paid INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE shopza_orders ADD COLUMN IF NOT EXISTS wallet_returned BOOLEAN NOT NULL DEFAULT FALSE",
)
# Columns that started as short VARCHARs and are now TEXT
TEXT_COLUMNS = {
    "products": {"image"},
    "seo_pages": {"seo_title", "meta_keywords", "canonical_url", "image_alt", "og_title", "twitter_title"},
}
log = logging.getLogger("uvicorn.error")
_lock = threading.Lock()
_done = False
_retry_at = 0.0


def version() -> str:
    """Changes when a table, a column, a statement above or the admin account changes."""
    tables = [f"{t.name}.{c.name}:{c.type}" for t in Base.metadata.sorted_tables for c in t.columns]
    plan = [*tables, *CHANGES, str(sorted((k, sorted(v)) for k, v in TEXT_COLUMNS.items())), ADMIN_EMAIL, str(bool(ADMIN_PASSWORD))]
    return hashlib.sha256("\n".join(plan).encode()).hexdigest()[:24]


def _update(wanted: str):
    with database.engine.begin() as conn:
        if conn.dialect.name == "postgresql":
            # Give up instead of waiting for another copy of the server
            conn.execute(text("SET LOCAL lock_timeout = '4s'"))
            conn.execute(text("SET LOCAL statement_timeout = '20s'"))
        Base.metadata.create_all(bind=conn)
        if conn.dialect.name == "postgresql":  # new SQLite files already have every column
            have = {(t, c): kind for t, c, kind in conn.execute(text(
                "SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema = current_schema()"))}
            for s in CHANGES:  # "ALTER TABLE <table> ADD COLUMN IF NOT EXISTS <column> ..."
                word = s.split()
                if (word[2], word[8]) not in have:
                    conn.execute(text(s))
            for table, columns in TEXT_COLUMNS.items():
                for column in columns:
                    if have.get((table, column)) == "character varying":
                        conn.execute(text(f"ALTER TABLE {table} ALTER COLUMN {column} TYPE TEXT"))
        with Session(bind=conn) as db:
            # Sample products only in an empty database, so deleted ones stay deleted
            if not any(db.scalar(select(func.count()).select_from(m)) for m in (Product, Offer, Setting)):
                seed_samples(db)
            seed_admin(db)
            seed_shop(db)
            row = db.get(Setting, KEY)
            if row:
                row.value = wanted
            else:
                db.add(Setting(key=KEY, value=wanted))
            db.flush()


def _current() -> str | None:
    try:
        with database.engine.connect() as conn:
            return conn.scalar(select(Setting.value).where(Setting.key == KEY))
    except OperationalError:
        if database.engine.dialect.name == "sqlite":  # no tables yet
            return None
        raise
    except SQLAlchemyError:  # no tables yet
        return None


def ready():
    """Called before the first database use. Raises only when the database cannot be reached."""
    global _done, _retry_at
    if _done or time.monotonic() < _retry_at:
        return
    with _lock:
        if _done or time.monotonic() < _retry_at:
            return
        wanted = version()
        if _current() != wanted:
            try:
                _update(wanted)
            except SQLAlchemyError:
                # Another copy may be doing the same work. Keep answering, and look again in a few seconds.
                log.exception("Database update did not finish")
                _retry_at = time.monotonic() + 10
                return
        _done = True
