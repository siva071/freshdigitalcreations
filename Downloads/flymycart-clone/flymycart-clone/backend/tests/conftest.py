"""Test setup: temp SQLite DB + admin env, set BEFORE importing the app."""
import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["JWT_SECRET"] = "test-secret"
os.environ["ADMIN_EMAIL"] = "admin@test.in"
os.environ["ADMIN_PASSWORD"] = "admin-pass-123"

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:  # context manager runs lifespan (tables + seed)
        yield c


@pytest.fixture(scope="session")
def auth_headers(client):
    r = client.post("/api/auth/signup", json={
        "name": "Test User", "email": "user@test.in",
        "phone": "9876543210", "password": "secret123",
    })
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
