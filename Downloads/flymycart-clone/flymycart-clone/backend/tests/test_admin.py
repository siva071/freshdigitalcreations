"""Admin panel: password login + protected endpoints.
ADMIN_PASSWORD is set to admin-pass-123 in conftest.py."""


def test_admin_login_wrong_password(client):
    r = client.post("/api/admin/login", json={"password": "wrong-password"})
    assert r.status_code == 401


def test_admin_login_right_password(client):
    r = client.post("/api/admin/login", json={"password": "admin-pass-123"})
    assert r.status_code == 200, r.text
    assert r.json()["access_token"]


def test_admin_stats_requires_token(client):
    assert client.get("/api/admin/stats").status_code == 401
    assert client.get("/api/admin/bookings").status_code == 401


def test_admin_stats_with_token(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    r = client.get("/api/admin/stats", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["products"] >= 4  # seeded Shopza products
    assert "bookings" in data and "users" in data


def test_admin_product_crud(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    r = client.post("/api/admin/products", headers=h, json={
        "name": "Test Sweet", "price": 199, "mrp": 249, "stock": 10, "is_active": True})
    assert r.status_code == 201, r.text
    pid = r.json()["id"]
    r = client.put(f"/api/admin/products/{pid}", headers=h, json={
        "name": "Test Sweet", "price": 179, "mrp": 249, "stock": 5, "is_active": False})
    assert r.status_code == 200 and r.json()["price"] == 179
    assert client.delete(f"/api/admin/products/{pid}", headers=h).status_code == 200


def test_admin_offer_image_round_trip(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    img = "data:image/png;base64,iVBORw0KGgo="
    r = client.post("/api/admin/offers", headers=h, json={
        "code": "IMGTEST10", "title": "Image Test", "description": "d",
        "discount_percent": 10, "valid_from": "", "valid_to": "",
        "is_active": True, "image_url": img})
    assert r.status_code == 201, r.text
    oid = r.json()["id"]
    assert r.json()["image_url"] == img
    # public API exposes the image too
    public = client.get("/api/offers").json()
    assert any(o["code"] == "IMGTEST10" and o["image_url"] == img for o in public)
    # seeded offer has a default banner image
    assert any(o["code"] == "XMAS15" and o["image_url"] == "/offers/christmas-special.svg" for o in public)
    # update image via admin
    r = client.put(f"/api/admin/offers/{oid}", headers=h, json={
        "code": "IMGTEST10", "title": "Image Test", "description": "d",
        "discount_percent": 10, "valid_from": "", "valid_to": "",
        "is_active": True, "image_url": "/offers/courier-offer.svg"})
    assert r.status_code == 200 and r.json()["image_url"] == "/offers/courier-offer.svg"
    assert client.delete(f"/api/admin/offers/{oid}", headers=h).status_code == 200


def test_admin_product_accepts_uploaded_picture(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    image = "data:image/jpeg;base64," + "A" * 60_000
    r = client.post("/api/admin/products", headers=h, json={"name": "Picture Sweet", "price": 10, "image": image})
    assert r.status_code == 201, r.text
    listed = next(p for p in client.get("/api/shopza/products").json() if p["name"] == "Picture Sweet")
    assert len(listed["image"]) < 100 and client.get(listed["image"]).headers["content-type"] == "image/jpeg"
    assert client.delete(f"/api/admin/products/{r.json()['id']}", headers=h).status_code == 200


def test_admin_product_too_long_text_is_a_clear_error(client):
    token = client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]
    r = client.post("/api/admin/products", headers={"Authorization": f"Bearer {token}"},
                    json={"name": "Long Tag", "price": 10, "tag": "z" * 61})
    assert r.status_code == 422


def test_server_error_keeps_cors_headers():
    """A crash must not look like a CORS problem in the browser."""
    from fastapi.testclient import TestClient

    from app.config import CORS_ORIGINS
    from app.database import get_db
    from app.main import app

    def broken():
        raise RuntimeError("boom")

    app.dependency_overrides[get_db] = broken
    try:
        with TestClient(app, raise_server_exceptions=False) as c:
            r = c.get("/api/shopza/products", headers={"Origin": CORS_ORIGINS[0]})
        assert r.status_code == 500
        assert r.headers["access-control-allow-origin"] == CORS_ORIGINS[0]
    finally:
        app.dependency_overrides.pop(get_db, None)
