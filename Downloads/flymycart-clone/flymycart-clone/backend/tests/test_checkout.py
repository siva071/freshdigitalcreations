"""Store checkout: the bill, delivery, coupons, payment and cancelling."""
import hashlib
import hmac

import httpx
import pytest

from app import razorpay, store

HOME = {"full_name": "Asha Rao", "phone": "9876543210", "line1": "12 Test Street", "city": "Bengaluru", "state": "Karnataka", "pincode": "560043", "country": "India"}
ABROAD = {**HOME, "phone": "+1 512 555 0100", "city": "Austin", "state": "Texas", "pincode": "78701", "country": "United States"}


def admin(client):
    return {"Authorization": "Bearer " + client.post("/api/admin/login", json={"password": "admin-pass-123"}).json()["access_token"]}


@pytest.fixture(autouse=True)
def no_keys(monkeypatch):
    """Other tests save payment keys"""
    monkeypatch.setattr(razorpay, "keys", lambda db: None)


@pytest.fixture()
def goods(client):
    h, made = admin(client), []
    for name, price, mrp, unit in (("Check Rice", 300, 400, "2 kg"), ("Check Tea", 120, 150, "2 x 250 g")):
        made.append(client.post("/api/admin/products", headers=h, json={"name": name, "price": price, "mrp": mrp, "unit": unit}).json()["id"])
    yield made
    for i in made:  # products in an order cannot be deleted, so take them off sale and free the name
        client.put(f"/api/admin/products/{i}", headers=h, json={"name": f"Old {i}", "price": 1, "is_active": False})


def bill(client, items, **more):
    return client.post("/api/shopza/summary", json={"items": [{"product_id": i, "quantity": n} for i, n in items], **more}).json()


def test_weight_from_pack_size():
    p = lambda unit, kg=0: type("P", (), {"unit": unit, "weight_kg": kg})()
    assert [round(store.weight_of(p(u), 0.5), 3) for u in ("500 g", "5 kg", "2 x 50 g", "500 ml", "1 litre", "Set of 2", "")] == [0.5, 5, 0.1, 0.5, 1, 0.5, 0.5]
    assert store.weight_of(p("500 g", 0.7), 0.5) == 0.7


def test_bill_in_india_and_abroad(client, goods):
    rice, tea = goods
    b = bill(client, [(rice, 1), (tea, 1)], country="India")
    assert (b["mrp"], b["goods"], b["shipping"], b["total"], b["methods"]) == (550, 420, 49, 469, ["cod"])
    assert bill(client, [(rice, 2)], country="India")["shipping"] == 0  # free above 499
    b = bill(client, [(rice, 1)], country="United States")
    assert b["weight_kg"] == 2.2 and len(b["options"]) > 1 and b["option"] == b["options"][0]["id"]
    assert b["options"] == sorted(b["options"], key=lambda o: o["price"]) and b["total"] == 300 + b["options"][0]["price"] and b["methods"] == ["later"]
    other = b["options"][-1]
    assert bill(client, [(rice, 1)], country="United States", option=other["id"])["total"] == 300 + other["price"]


def test_cash_order_with_coupon_then_cancel(client, goods, auth_headers):
    h = admin(client)
    client.post("/api/admin/coupons", headers=h, json={"code": "SAVE50", "title": "Fifty", "discount_type": "fixed", "discount_value": 50, "usage_limit": 1})
    items = [{"product_id": goods[0], "quantity": 1}]
    assert bill(client, [(goods[0], 1)], coupon="nope")["coupon_error"]
    b = bill(client, [(goods[0], 1)], coupon="save50")
    assert (b["discount"], b["total"]) == (50, 299)
    body = {"items": items, "address": HOME, "coupon": "save50", "payment_method": "cod", "total": 299}
    assert client.post("/api/shopza/orders", headers=auth_headers, json={**body, "total": 1}).status_code == 409
    assert client.post("/api/shopza/orders", json=body).status_code == 401
    o = client.post("/api/shopza/orders", headers=auth_headers, json=body).json()
    assert (o["status"], o["total"], o["goods"], o["shipping"], o["address"]["city"]) == ("placed", 299, 300, 49, "Bengaluru")
    assert o["items"][0]["product_name"] == "Check Rice (2 kg)" and [e["status"] for e in o["events"]] == ["placed"]
    assert client.post("/api/shopza/orders", headers=auth_headers, json=body).status_code == 409  # the coupon is used up
    client.patch(f"/api/admin/orders/{o['id']}", headers=h, json={"status": "confirmed"})
    assert client.post(f"/api/shopza/orders/{o['id']}/cancel", headers=auth_headers).status_code == 409
    client.patch(f"/api/admin/orders/{o['id']}", headers=h, json={"status": "placed"})
    done = client.post(f"/api/shopza/orders/{o['id']}/cancel", headers=auth_headers).json()
    assert done["status"] == "cancelled" and [e["status"] for e in done["events"]] == ["placed", "confirmed", "placed", "cancelled"]
    assert not bill(client, [(goods[0], 1)], coupon="save50")["coupon_error"]  # free to use again


def test_address_is_checked(client, goods, auth_headers):
    body = {"items": [{"product_id": goods[0], "quantity": 1}], "payment_method": "cod"}
    for bad in ({"pincode": "1234"}, {"phone": "12345678"}, {"line1": ""}):
        assert client.post("/api/shopza/orders", headers=auth_headers, json={**body, "address": {**HOME, **bad}}).status_code == 422
    assert client.post("/api/shopza/orders", headers=auth_headers, json={**body, "address": ABROAD}).status_code == 409  # no cash abroad


def test_orders_are_private(client, goods, auth_headers):
    o = client.post("/api/shopza/orders", headers=auth_headers, json={"items": [{"product_id": goods[1], "quantity": 1}], "address": HOME, "payment_method": "cod"}).json()
    other = client.post("/api/auth/signup", json={"name": "Other", "email": "other-shop@test.in", "password": "secret123"}).json()["access_token"]
    for method, path in (("get", ""), ("post", "/cancel"), ("post", "/pay")):
        assert getattr(client, method)(f"/api/shopza/orders/{o['id']}{path}", headers={"Authorization": f"Bearer {other}"}).status_code == 404
    assert client.get(f"/api/shopza/orders/{o['id']}", headers=auth_headers).json()["total"] == 169


def test_online_payment(client, goods, auth_headers, monkeypatch):
    sent, paid = [], []

    def gateway(method, url, auth, json, timeout):
        sent.append((method, url, json))
        if url.endswith("/orders"):
            return httpx.Response(200, json={"id": f"order_{len(sent)}"})
        return httpx.Response(200, json={"items": paid})
    monkeypatch.setattr(razorpay, "keys", lambda db: ("rzp_test_abc", "secret", "Globe Courier"))
    monkeypatch.setattr(razorpay.httpx, "request", gateway)
    body = {"items": [{"product_id": goods[0], "quantity": 2}], "address": HOME, "payment_method": "online", "total": 600}
    o = client.post("/api/shopza/orders", headers=auth_headers, json=body).json()
    assert o["status"] == "awaiting_payment" and o["pay"]["amount"] == 60000 and o["pay"]["key"] == "rzp_test_abc" and "secret" not in str(o)
    assert sent[0][2]["amount"] == 60000
    good = hmac.new(b"secret", f"{o['pay']['order_id']}|pay_1".encode(), hashlib.sha256).hexdigest()
    path = f"/api/shopza/orders/{o['id']}"
    assert client.post(path + "/paid", headers=auth_headers, json={"razorpay_payment_id": "pay_1", "razorpay_signature": "0" * 64}).status_code == 400
    assert client.get(path, headers=auth_headers).json()["payment_status"] == "pending"
    done = client.post(path + "/paid", headers=auth_headers, json={"razorpay_payment_id": "pay_1", "razorpay_signature": good}).json()
    assert (done["status"], done["payment_status"]) == ("placed", "paid")
    assert any(t["awb"] == f"SHOP-{o['id']}" and t["amount"] == 600 for t in client.get("/api/admin/payments", headers=admin(client)).json()["transactions"])
    # Window closed after paying: the order page finds the payment. A smaller amount does not count.
    o = client.post("/api/shopza/orders", headers=auth_headers, json=body).json()
    paid[:] = [{"id": "pay_2", "status": "captured", "amount": 100, "currency": "INR"}]
    assert client.get(f"/api/shopza/orders/{o['id']}", headers=auth_headers).json()["status"] == "awaiting_payment"
    paid[:] = [{"id": "pay_2", "status": "captured", "amount": 60000, "currency": "INR"}]
    assert client.get(f"/api/shopza/orders/{o['id']}", headers=auth_headers).json()["payment_status"] == "paid"


def test_failed_gateway_saves_no_order(client, goods, auth_headers, monkeypatch):
    monkeypatch.setattr(razorpay, "keys", lambda db: ("rzp_test_abc", "secret", ""))
    monkeypatch.setattr(razorpay.httpx, "request", lambda *a, **k: httpx.Response(500))
    before = len(client.get("/api/shopza/orders", headers=auth_headers).json())
    r = client.post("/api/shopza/orders", headers=auth_headers, json={"items": [{"product_id": goods[0], "quantity": 1}], "address": HOME, "payment_method": "online"})
    assert r.status_code == 502 and len(client.get("/api/shopza/orders", headers=auth_headers).json()) == before


def test_store_settings(client, goods):
    h = admin(client)
    s = client.get("/api/admin/store-settings", headers=h).json()
    assert client.put("/api/admin/store-settings", headers=h, json={**s, "fee": 30, "handling": 5, "cod": False, "min_order": 1000}).status_code == 200
    b = bill(client, [(goods[0], 1)])
    assert (b["shipping"], b["handling"], b["total"], b["min_order"], b["methods"]) == (30, 5, 335, 1000, ["later"])
    client.put("/api/admin/store-settings", headers=h, json=s)
    assert client.get("/api/shopza/config").json()["fee"] == 49
