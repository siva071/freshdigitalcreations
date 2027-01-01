"""Quote requests, coupons, payments, wallets, rates and password change."""
import pytest

PW = "admin-pass-123"


def sign_in(client, pw=PW):
    return {"Authorization": "Bearer " + client.post("/api/admin/login", json={"password": pw}).json()["access_token"]}


@pytest.fixture
def admin(client):
    return sign_in(client)


def book(client, auth_headers, **extra):
    r = client.post("/api/bookings", headers=auth_headers, json={
        "destination_country": "Canada", "category": "Gifts", "weight_kg": 2, "carrier": "UPS Worldwide", "phone": "9876543210", **extra})
    assert r.status_code == 201, r.text
    return r.json()


def test_new_sections_need_admin(client, auth_headers):
    for path in ("quote-requests", "coupons", "wallets", "rates", "payments", "me", "search?q=ab"):
        assert client.get(f"/api/admin/{path}").status_code == 401
        assert client.get(f"/api/admin/{path}", headers=auth_headers).status_code == 401


def test_quote_is_listed_and_marked_selected(client, admin, auth_headers):
    client.post("/api/rates/quote", json={"destination_country": "Canada", "weight_kg": 2, "phone": "+91 98765 43210"})
    row = client.get("/api/admin/quote-requests", headers=admin).json()["items"][0]
    assert row["destination"] == "Canada" and row["status"] == "completed" and row["phone"] == "9876543210"
    book(client, auth_headers)
    data = client.get("/api/admin/quote-requests", headers=admin).json()
    assert next(i for i in data["items"] if i["id"] == row["id"])["status"] == "selected"


def test_coupon_and_payment_on_booking(client, admin, auth_headers):
    b = book(client, auth_headers)
    full = b["estimated_price"]
    c = {"code": "save20", "title": "Save", "discount_value": 20, "max_discount": 100, "usage_limit": 1}
    assert client.post("/api/admin/coupons", headers=admin, json=c).status_code == 201
    url = f"/api/admin/bookings/{b['id']}"
    r = client.patch(url, headers=admin, json={"coupon_code": "SAVE20"}).json()
    assert r["estimated_price"] == full - 100 and r["discount"] == 100
    other = book(client, auth_headers)
    assert client.patch(f"/api/admin/bookings/{other['id']}", headers=admin, json={"coupon_code": "SAVE20"}).status_code == 409
    assert client.patch(url, headers=admin, json={"payment_status": "refunded"}).status_code == 409
    assert client.patch(url, headers=admin, json={"payment_status": "paid", "payment_method": "upi"}).status_code == 200
    assert client.patch(url, headers=admin, json={"estimated_price": 5}).status_code == 409
    assert client.patch(url, headers=admin, json={"payment_status": "refunded"}).status_code == 200
    s = client.get("/api/admin/payments", headers=admin).json()["summary"]
    assert s["collected"] == s["refunded"] == full - 100 and s["net"] == 0


def test_wallet_cannot_go_negative_or_huge(client, admin, auth_headers):
    uid = client.get("/api/auth/me", headers=auth_headers).json()["id"]
    url = f"/api/admin/wallets/{uid}"
    assert client.post(url, headers=admin, json={"amount": 500, "note": "gift"}).json()["balance"] == 500
    assert client.post(url, headers=admin, json={"amount": -501, "note": "x"}).status_code == 409
    assert client.post(url, headers=admin, json={"amount": 7_238_472_983, "note": "typo"}).status_code == 422
    assert client.post(url, headers=admin, json={"amount": -500, "note": "undo"}).json()["balance"] == 0


def test_rates_change_real_quotes(client, admin):
    old = client.get("/api/admin/rates", headers=admin).json()
    off = [{**c, "active": c["name"] != "DHL Express"} for c in old["international"]]
    assert client.put("/api/admin/rates", headers=admin, json={"countries": {"Canada": 1000}, "international": off}).status_code == 200
    q = client.post("/api/rates/quote", json={"destination_country": "Canada", "weight_kg": 1}).json()["quotes"]
    assert {x["carrier"]: x["price"] for x in q}["UPS Worldwide"] == 1000 and "DHL Express" not in [x["carrier"] for x in q]
    assert client.put("/api/admin/rates", headers=admin, json={"countries": {"Canada": 0}}).status_code == 422
    client.put("/api/admin/rates", headers=admin, json=old)


def test_payment_secret_is_never_returned(client, admin):
    from app.database import SessionLocal
    from app.models import Setting
    r = client.put("/api/admin/payments/settings", headers=admin, json={"key_id": "rzp_test_abc", "key_secret": "top-secret-value"})
    assert r.status_code == 200, r.text
    assert "top-secret-value" not in client.get("/api/admin/payments", headers=admin).text
    with SessionLocal() as db:
        assert "top-secret-value" not in db.get(Setting, "razorpay").value


def test_password_change_signs_out_old_tokens(client, admin):
    change = lambda a, b, h: client.post("/api/admin/password", headers=h, json={"current_password": a, "new_password": b})
    assert change("wrong", "newpass123", admin).status_code == 400
    assert change(PW, "onlyletters", admin).status_code == 422
    new = {"Authorization": "Bearer " + change(PW, "newpass123", admin).json()["access_token"]}
    assert client.get("/api/admin/stats", headers=admin).status_code == 401
    assert client.get("/api/admin/stats", headers=new).status_code == 200
    assert client.post("/api/admin/login", json={"password": PW}).status_code == 401
    assert change("newpass123", PW, new).status_code == 200
