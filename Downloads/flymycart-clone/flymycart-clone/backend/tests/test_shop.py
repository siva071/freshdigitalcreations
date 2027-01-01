"""Store: samples, categories, and uploaded pictures."""
import base64

from app.catalogue import CATEGORIES, SAMPLES

PNG = "data:image/png;base64," + base64.b64encode(b"\x89PNG picture " * 40).decode()


def admin(client):
    return {"Authorization": "Bearer " + client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]}


def test_store_data(client, auth_headers):
    shop = {p["name"]: p for p in client.get("/api/shopza/products").json()}
    assert len(shop) >= len(SAMPLES) + 4 and len(SAMPLES) == 54
    assert {p["category"] for p in SAMPLES} == {c[0] for c in CATEGORIES}
    assert all(p["price"] < p["mrp"] for p in SAMPLES) and len({p["name"] for p in SAMPLES}) == 54
    assert shop["Kaju Katli"]["category"] == "Sweets & Snacks" and shop["Basmati Rice"]["unit"] == "5 kg"
    assert shop["Basmati Rice"]["rating"] == ""  # no invented ratings


def test_uploaded_picture_is_served_separately(client):
    h = admin(client)
    body = {"name": "Photo test", "price": 10, "image": PNG, "category": "Ethnic Wear", "unit": "1 piece", "stock": 3}
    p = client.post("/api/admin/products", headers=h, json=body).json()
    row = next(x for x in client.get("/api/shopza/products").json() if x["id"] == p["id"])
    assert row["image"].startswith(f"/api/shopza/products/{p['id']}/image?v=") and row["left"] == 3
    r = client.get(row["image"])
    assert r.status_code == 200 and r.headers["content-type"] == "image/png" and r.content.startswith(b"\x89PNG")
    # Saving the form with the short link keeps the picture
    listed = next(x for x in client.get("/api/admin/products", headers=h).json() if x["id"] == p["id"])
    assert client.put(f"/api/admin/products/{p['id']}", headers=h, json={**body, "image": listed["image"], "price": 12}).status_code == 200
    assert client.get(row["image"]).content.startswith(b"\x89PNG")
    client.delete(f"/api/admin/products/{p['id']}", headers=h)
    assert client.get(row["image"]).status_code == 404


def test_renaming_a_category_moves_its_products(client):
    h = admin(client)
    row = client.post("/api/admin/rows/shop_category", headers=h, json={"name": "Pooja Needs"}).json()
    assert client.post("/api/admin/rows/shop_category", headers=h, json={"name": "pooja needs"}).status_code == 409
    client.put(f"/api/admin/rows/shop_category/{row['id']}", headers=h, json={"name": "Pooja Store"})
    assert any(p["category"] == "Pooja Store" for p in client.get("/api/shopza/products").json())
    assert client.get("/api/site-content").json()["shop_category"][0]["name"] == "Pooja Store"
    client.post("/api/admin/rows/shop_category/delete", headers=h, json={"all": True})


def test_samples_can_be_removed_in_one_step(client, auth_headers):
    h = admin(client)
    products = client.get("/api/admin/products", headers=h).json()
    rice, tea = (next(p for p in products if p["name"] == n) for n in ("Basmati Rice", "Assam Tea"))
    client.post("/api/shopza/orders", headers=auth_headers, json={"items": [{"product_id": rice["id"], "quantity": 1}]})
    client.put(f"/api/admin/products/{tea['id']}", headers=h, json={**tea, "price": 250})  # checked by the owner
    assert "hidden" in client.delete("/api/admin/sample-products", headers=h).json()["message"]
    assert not any(p["sample"] for p in client.get("/api/admin/products", headers=h).json())
    left = {p["name"] for p in client.get("/api/shopza/products").json()}
    assert {"Assam Tea", "Kaju Katli"} <= left and "Basmati Rice" not in left and "Toor Dal" not in left
