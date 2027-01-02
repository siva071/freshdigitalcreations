"""The booking page: bill with GST, coupon, wallet, and the identity document."""
import pytest

QUOTE = {"shipment_type": "international", "destination_country": "Germany", "category": "Electronics", "weight_kg": 23}
PEOPLE = {"sender_name": "Asha Rao", "phone": "+919876543210", "pickup_address": "12 Test Street, Bengaluru", "receiver_name": "Max Test",
          "receiver_phone": "+4915112345678", "receiver_address": "5 Test Weg, Berlin", "notes": "Call first", "insurance": True}


@pytest.fixture()
def admin(client):
    return {"Authorization": "Bearer " + client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]}


@pytest.fixture()
def route(client):
    q = client.post("/api/rates/quote", json=QUOTE).json()
    assert q["gst_percent"] == 18
    return {**QUOTE, "carrier": q["quotes"][0]["carrier"]}, q["quotes"][0]["price"]


def bill(client, h, route, **more):
    return client.post("/api/bookings/summary", headers=h, json={**route, **more}).json()


def confirm(client, h, route, **more):
    return client.post("/api/bookings/confirm", headers=h, json={**route, **PEOPLE, **more})


def wallet(client, h):
    return client.get("/api/wallet", headers=h).json()["balance"]


def fill(client, admin, h, amount):
    uid = client.get("/api/auth/me", headers=h).json()["id"]
    now = wallet(client, h)
    if amount != now:
        assert client.post(f"/api/admin/wallets/{uid}", headers=admin, json={"amount": amount - now, "note": "Test"}).status_code == 201


def test_cash_booking_with_gst(client, auth_headers, admin, route):
    body, price = route
    b = bill(client, auth_headers, body)
    assert (b["quoted"], b["gst"], b["total"]) == (price, round(price * .18), price + round(price * .18))
    assert confirm(client, auth_headers, body, total=b["total"] - 1).status_code == 409
    assert client.post("/api/bookings/confirm", json={**body, **PEOPLE, "total": b["total"]}).status_code == 401
    for bad in ({"phone": "+911234567890"}, {"sender_name": ""}, {"receiver_address": "x"}, {"receiver_phone": "12"}):
        assert confirm(client, auth_headers, body, total=b["total"], **bad).status_code == 422
    made = confirm(client, auth_headers, body, total=b["total"])
    assert made.status_code == 201, made.text
    made = made.json()
    assert (made["estimated_price"], made["gst"], made["payment_status"]) == (b["total"], b["gst"], "unpaid")
    row = next(x for x in client.get("/api/admin/bookings", headers=admin).json() if x["id"] == made["id"])
    assert (row["phone"], row["receiver_phone"], row["sender_name"], row["notes"], row["insurance"]) == ("9876543210", "+4915112345678", "Asha Rao", "Call first", True)
    track = client.get(f"/api/track/{made['awb']}").text
    assert "Asha" not in track and "Test Weg" not in track  # tracking is public


def test_coupon_comes_off_before_gst(client, auth_headers, admin, route):
    body, price = route
    client.post("/api/admin/coupons", headers=admin, json={"code": "PAGE100", "title": "Hundred", "discount_type": "fixed", "discount_value": 100, "usage_limit": 1})
    assert bill(client, auth_headers, body, coupon="nope")["coupon_error"]
    b = bill(client, auth_headers, body, coupon="page100")
    assert b["total"] == price - 100 + round((price - 100) * .18)
    made = confirm(client, auth_headers, body, coupon="PAGE100", total=b["total"]).json()
    assert confirm(client, auth_headers, body, coupon="PAGE100", total=b["total"]).status_code == 409  # used up
    url = f"/api/admin/bookings/{made['id']}"
    off = client.patch(url, headers=admin, json={"coupon_code": ""}).json()
    assert off["estimated_price"] == price + round(price * .18)  # GST follows when the admin takes the coupon off
    new = client.patch(url, headers=admin, json={"estimated_price": 1180}).json()
    assert (new["quoted_rate"], new["gst"], new["estimated_price"]) == (1000, 180, 1180)


def test_wallet_pays_and_money_returns_on_cancel(client, auth_headers, admin, route):
    body, _ = route
    fill(client, admin, auth_headers, 0)
    assert bill(client, auth_headers, body)["methods"] == ["cod"]
    total = bill(client, auth_headers, body)["total"]
    assert confirm(client, auth_headers, body, total=total, payment_method="wallet").status_code == 409
    fill(client, admin, auth_headers, total + 50)
    assert bill(client, auth_headers, body)["methods"] == ["cod", "wallet"]
    b = confirm(client, auth_headers, body, total=total, payment_method="wallet").json()
    assert (b["payment_status"], b["wallet_paid"], wallet(client, auth_headers)) == ("paid", total, 50)
    url = f"/api/admin/bookings/{b['id']}"
    assert client.patch(url, headers=admin, json={"payment_status": "unpaid"}).status_code == 409
    assert client.delete(url, headers=admin).status_code == 409
    done = client.patch(url, headers=admin, json={"status": "cancelled"}).json()
    assert done["payment_status"] == "refunded" and wallet(client, auth_headers) == total + 50
    client.patch(url, headers=admin, json={"status": "on_hold"}); client.patch(url, headers=admin, json={"status": "cancelled"})
    assert wallet(client, auth_headers) == total + 50  # returned once
    assert client.delete(url, headers=admin).status_code == 200


def test_wallet_with_the_rest_in_cash(client, auth_headers, admin, route):
    body, _ = route
    fill(client, admin, auth_headers, 200)
    b = bill(client, auth_headers, body)
    assert b["methods"] == ["cod", "wallet_cod"]
    made = confirm(client, auth_headers, body, total=b["total"], payment_method="wallet_cod").json()
    assert (made["wallet_paid"], made["payment_status"], wallet(client, auth_headers)) == (200, "unpaid", 0)
    url = f"/api/admin/bookings/{made['id']}"
    assert client.patch(url, headers=admin, json={"estimated_price": 100}).status_code == 409
    assert client.patch(url, headers=admin, json={"payment_status": "paid", "payment_method": "wallet_cod"}).status_code == 200
    paid = [t for t in client.get("/api/admin/payments", headers=admin).json()["transactions"] if t["awb"] == made["awb"]]
    assert sorted(t["amount"] for t in paid) == [200, b["total"] - 200]
    client.patch(url, headers=admin, json={"payment_status": "refunded"})
    assert wallet(client, auth_headers) == 200
    fill(client, admin, auth_headers, 0)


def test_document_is_private(client, auth_headers, admin, route):
    body, _ = route
    b = confirm(client, auth_headers, body, total=bill(client, auth_headers, body)["total"]).json()
    url, pdf = f"/api/bookings/{b['id']}/document", b"%PDF-1.4 secret test"
    send = lambda data, h=auth_headers: client.put(url, params={"name": "my id.pdf"}, content=data, headers={**h, "Content-Type": "application/octet-stream"})
    assert send(b"<html>").status_code == 422 and send(b"%PDF-" + b"0" * 3_600_000).status_code == 413
    assert send(pdf).json() == {"name": "my id.pdf"}
    other = client.post("/api/auth/signup", json={"name": "Other", "email": "other-doc@test.in", "password": "secret123"}).json()["access_token"]
    assert send(pdf, {"Authorization": f"Bearer {other}"}).status_code == 404
    a = f"/api/admin/bookings/{b['id']}/document"
    assert client.get(a).status_code in (401, 403) and client.get(a, headers=auth_headers).status_code in (401, 403)
    r = client.get(a, headers=admin)
    assert r.content == pdf and r.headers["cache-control"] == "no-store"
    from app.database import SessionLocal
    from app.models import BookingDocument
    with SessionLocal() as db:
        assert b"secret" not in db.get(BookingDocument, b["id"]).data
    assert client.delete(a, headers=admin).json()["document_name"] == "" and client.get(a, headers=admin).status_code == 404


def test_settings_and_old_bookings(client, auth_headers, admin, route):
    body, price = route
    client.put("/api/admin/booking-settings", headers=admin, json={"gst": 0, "cod": True, "wallet": False})
    assert bill(client, auth_headers, body)["total"] == price
    assert client.put("/api/admin/booking-settings", headers=admin, json={"gst": 18, "cod": False, "wallet": False}).status_code == 422
    client.put("/api/admin/booking-settings", headers=admin, json={"gst": 18, "cod": True, "wallet": True})
    old = client.post("/api/bookings", headers=auth_headers, json=body).json()  # the phone app
    assert old["estimated_price"] == price and old["gst"] == 0
