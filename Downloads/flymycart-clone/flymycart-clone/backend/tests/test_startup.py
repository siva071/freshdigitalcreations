"""The server must start and answer without waiting for the database."""
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, delete, event, select

from app import database, setup_db
from app.config import CORS_ORIGINS
from app.main import app
from app.models import Product


def test_health_and_preflight_never_use_the_database(client, monkeypatch):
    monkeypatch.setattr(setup_db, "ready", lambda: 1 / 0)
    assert client.get("/api/health").status_code == 200
    r = client.options("/api/admin/orders", headers={"Origin": CORS_ORIGINS[0], "Access-Control-Request-Method": "GET", "Access-Control-Request-Headers": "authorization"})
    assert r.status_code == 200 and r.headers["access-control-allow-origin"] == CORS_ORIGINS[0]


def test_unreachable_database_gives_a_clear_answer(client, monkeypatch):
    monkeypatch.setattr(database, "engine", create_engine("sqlite:////no/such/folder/x.db"))
    monkeypatch.setattr(database, "SessionLocal", lambda: database.Session_for_test(database.engine))
    monkeypatch.setattr(database, "Session_for_test", __import__("sqlalchemy.orm", fromlist=["Session"]).Session, raising=False)
    r = TestClient(app).get("/api/shopza/products", headers={"Origin": CORS_ORIGINS[0]})
    assert r.status_code == 503 and "not answering" in r.json()["detail"]
    assert r.headers["access-control-allow-origin"] == CORS_ORIGINS[0]


def test_second_start_only_reads_the_marker_and_keeps_deletions(client, monkeypatch):
    with database.SessionLocal() as db:
        p = db.scalar(select(Product).where(Product.name == "Ghee Laddu"))
        keep = {c.name: getattr(p, c.name) for c in Product.__table__.columns}
        db.execute(delete(Product).where(Product.id == p.id)); db.commit()
    seen = []
    listen = lambda conn, cur, sql, *a: seen.append(sql)
    event.listen(database.engine, "before_cursor_execute", listen)
    monkeypatch.setattr(setup_db, "_done", False)
    setup_db.ready()
    assert len(seen) == 1 and seen[0].startswith("SELECT")
    monkeypatch.setattr(setup_db, "_done", False)
    monkeypatch.setattr(setup_db, "version", lambda: "next release")
    setup_db.ready()
    event.remove(database.engine, "before_cursor_execute", listen)
    with database.SessionLocal() as db:
        assert db.scalar(select(Product).where(Product.name == "Ghee Laddu")) is None
        db.add(Product(**keep)); db.commit()
