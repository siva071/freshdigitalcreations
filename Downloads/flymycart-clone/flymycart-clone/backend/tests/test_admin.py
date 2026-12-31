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
