"""The wallet in courier bookings and store orders: it pays first, follows price changes, and comes back once."""
import pytest

from app import razorpay
from test_booking_page import PEOPLE, QUOTE, bill, confirm, fill, wallet
from test_booking_page import admin, route  # noqa: F401 (fixtures)
from test_checkout import HOME


@pytest.fixture(autouse=True)
def no_keys(monkeypatch):
    monkeypatch.setattr(razorpay, "keys", lambda db: None)


@pytest.fixture()
def me(client):
    import uuid
    t = client.post("/api/auth/signup", json={"name": "Wallet Test", "email": f"{uuid.uuid4().hex}@test.in", "password": "secret123"}).json()["access_token"]
    return {"Authorization": f"Bearer {t}"}


@pytest.fixture()
def rice(client, admin):  # noqa: F811
    i = client.post("/api/admin/products", headers=admin, json={"name": "Wallet Rice", "price": 600, "mrp": 700, "unit": "1 kg"}).json()["id"]
    yield i
    client.put(f"/api/admin/products/{i}", headers=admin, json={"name": f"Old {i}", "price": 1, "is_active": False})


def test_booking_price_changes_move_the_wallet(client, me, admin, route):  # noqa: F811
    body, _ = route
    total = bill(client, me, body)["total"]
    fill(client, admin, me, total + 300)
    b = confirm(client, me, body, total=total, payment_method="wallet", wallet_used=total).json()
    url = f"/api/admin/bookings/{b['id']}"
    form = {"payment_method": "wallet", "payment_status": "paid", "coupon_code": ""}  # the admin form sends the old values too
    low = client.patch(url, headers=admin, json={**form, "estimated_price": total - 100}).json()
    assert (low["payment_status"], low["wallet_paid"], low["price_was"], wallet(client, me)) == ("paid", total - 100, total, 400)
    high = client.patch(url, headers=admin, json={**form, "estimated_price": total + 500}).json()
    assert (high["payment_status"], high["payment_method"], high["wallet_paid"], wallet(client, me)) == ("unpaid", "wallet_cod", total - 100, 400)
    assert client.get(url + "/wallet", headers=admin).json() == {"balance": 400} and client.get(url + "/wallet", headers=me).status_code in (401, 403)
    pay = f"/api/bookings/{b['id']}/wallet"
    assert client.post(pay, headers=me, json={"amount": 600}).status_code == 409  # not the amount the customer saw
    other = client.post("/api/auth/signup", json={"name": "Other", "email": f"o{b['id']}@wallet.in", "password": "secret123"}).json()["access_token"]
    assert client.post(pay, headers={"Authorization": f"Bearer {other}"}, json={"amount": 400}).status_code == 404
    part = client.post(pay, headers=me, json={"amount": 400}).json()
    assert (part["payment_status"], part["wallet_paid"], wallet(client, me)) == ("unpaid", total + 300, 0)
    assert client.patch(url, headers=admin, json={"from_wallet": True}).status_code == 409
    fill(client, admin, me, 250)
    done = client.patch(url, headers=admin, json={"from_wallet": True}).json()
    assert (done["payment_status"], done["payment_method"], done["wallet_paid"], wallet(client, me)) == ("paid", "wallet", total + 500, 50)
    client.patch(url, headers=admin, json={"status": "cancelled"})
    assert wallet(client, me) == total + 550
    assert client.post(pay, headers=me, json={"amount": 1}).status_code == 409


def test_cash_part_and_old_bookings(client, me, admin, route):  # noqa: F811
    body, price = route
    total = bill(client, me, body)["total"]
    fill(client, admin, me, 200)
    assert confirm(client, me, body, total=total, payment_method="wallet_cod", wallet_used=150).status_code == 409
    b = confirm(client, me, body, total=total, payment_method="wallet_cod", wallet_used=200).json()
    url = f"/api/admin/bookings/{b['id']}"
    low = client.patch(url, headers=admin, json={"estimated_price": 120, "payment_method": "wallet_cod", "payment_status": "unpaid"}).json()
    assert (low["payment_status"], low["wallet_paid"], wallet(client, me)) == ("paid", 120, 80)
    old = client.post("/api/bookings", headers=me, json=body).json()  # from the phone app
    paid = client.post(f"/api/bookings/{old['id']}/wallet", headers=me, json={"amount": 80}).json()
    assert (paid["payment_method"], paid["wallet_paid"]) == ("wallet_cod", 80)
    cash = client.patch(f"/api/admin/bookings/{old['id']}", headers=admin, json={"payment_status": "paid"}).json()
    assert cash["payment_status"] == "paid"
    assert client.patch(f"/api/admin/bookings/{old['id']}", headers=admin, json={"estimated_price": price + 10}).status_code == 409


def shop_bill(client, h, rice, **more):  # noqa: F811
    return client.post("/api/shopza/summary", headers=h, json={"items": [{"product_id": rice, "quantity": 1}], "country": "India", **more}).json()


def order(client, h, rice, **more):  # noqa: F811
    return client.post("/api/shopza/orders", headers=h, json={"items": [{"product_id": rice, "quantity": 1}], "address": HOME, "total": 600, **more})


def test_store_order_paid_from_wallet(client, me, admin, rice):  # noqa: F811
    assert shop_bill(client, {}, rice, use_wallet=True)["wallet_used"] == 0  # not signed in
    fill(client, admin, me, 1000)
    assert shop_bill(client, me, rice)["methods"] == ["cod"] and shop_bill(client, me, rice)["to_pay"] == 600
    b = shop_bill(client, me, rice, use_wallet=True)
    assert (b["wallet"], b["wallet_used"], b["to_pay"], b["methods"]) == (1000, 600, 0, ["wallet"])
    assert order(client, me, rice, payment_method="wallet").status_code == 409  # without use_wallet
    o = order(client, me, rice, payment_method="wallet", use_wallet=True, wallet_used=600).json()
    assert (o["payment_status"], o["status"], o["wallet_paid"], wallet(client, me)) == ("paid", "placed", 600, 400)
    url = f"/api/admin/orders/{o['id']}"
    assert client.delete(url, headers=admin).status_code == 409 and client.patch(url, headers=admin, json={"payment_status": "pending"}).status_code == 409
    done = client.post(f"/api/shopza/orders/{o['id']}/cancel", headers=me).json()
    assert (done["payment_status"], done["wallet_returned"], wallet(client, me)) == ("refunded", True, 1000)
    client.patch(url, headers=admin, json={"status": "cancelled"})
    assert wallet(client, me) == 1000  # returned once
    assert client.patch(url, headers=admin, json={"status": "placed"}).status_code == 409
    assert client.delete(url, headers=admin).status_code == 200


def test_store_order_with_the_rest_in_cash(client, me, admin, rice):  # noqa: F811
    fill(client, admin, me, 250)
    b = shop_bill(client, me, rice, use_wallet=True)
    assert (b["wallet_used"], b["to_pay"], b["methods"]) == (250, 350, ["cod"])
    assert order(client, me, rice, payment_method="cod", use_wallet=True, wallet_used=100).status_code == 409
    o = order(client, me, rice, payment_method="cod", use_wallet=True, wallet_used=250).json()
    assert (o["payment_status"], o["wallet_paid"], wallet(client, me)) == ("pending", 250, 0)
    x = client.patch(f"/api/admin/orders/{o['id']}", headers=admin, json={"status": "cancelled"}).json()
    assert x["wallet_returned"] and wallet(client, me) == 250
    old = order(client, me, rice, payment_method="cod").json()  # the phone app: no wallet
    assert old["wallet_paid"] == 0 and wallet(client, me) == 250


def test_online_payment_is_only_the_rest(client, me, admin, rice, monkeypatch):  # noqa: F811
    asked = []
    monkeypatch.setattr(razorpay, "keys", lambda db: ("rzp_test_x", "secret", "Shop"))
    monkeypatch.setattr(razorpay, "create_order", lambda db, i, rupees: asked.append(rupees) or "order_w")
    monkeypatch.setattr(razorpay, "signature_ok", lambda *a: True)
    fill(client, admin, me, 250)
    o = order(client, me, rice, payment_method="online", use_wallet=True).json()
    assert asked == [350] and o["pay"]["amount"] == 35000 and o["status"] == "awaiting_payment" and wallet(client, me) == 0
    client.post(f"/api/shopza/orders/{o['id']}/cancel", headers=me)
    assert wallet(client, me) == 250  # the customer did not pay the rest
    o = order(client, me, rice, payment_method="online", use_wallet=True).json()
    paid = client.post(f"/api/shopza/orders/{o['id']}/paid", headers=me, json={"razorpay_payment_id": "pay_w", "razorpay_signature": "s"}).json()
    assert (paid["payment_status"], paid["status"]) == ("paid", "placed")
    rows = [t["amount"] for t in client.get("/api/admin/payments", headers=admin).json()["transactions"] if t["awb"] == f"SHOP-{o['id']}"]
    assert sorted(rows) == [250, 350]


def test_switch_off(client, me, admin, rice):  # noqa: F811
    s = client.get("/api/admin/store-settings", headers=admin).json()
    fill(client, admin, me, 250)
    client.put("/api/admin/store-settings", headers=admin, json={**s, "wallet": False})
    b = shop_bill(client, me, rice, use_wallet=True)
    client.put("/api/admin/store-settings", headers=admin, json=s)
    assert (b["wallet_on"], b["wallet_used"], b["to_pay"]) == (False, 0, 600)
