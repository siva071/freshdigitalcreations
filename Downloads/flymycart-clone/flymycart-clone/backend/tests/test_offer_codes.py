"""The codes on the Offers page work at the courier checkout, in the store and in the admin."""
from test_booking_page import bill, confirm
from test_booking_page import admin, route  # noqa: F401 (fixtures)
from test_checkout import HOME


def make(client, admin, code, **more):  # noqa: F811
    r = client.post("/api/admin/offers", headers=admin, json={"code": code, "title": code, "discount_percent": 10, **more})
    assert r.status_code == 201, r.text
    return r.json()


def test_offer_works_everywhere(client, auth_headers, admin, route):  # noqa: F811
    body, price = route
    o = make(client, admin, "every10")
    off = round(price * .1)
    b = bill(client, auth_headers, body, coupon=" Every10 ")
    assert (b["discount"], b["coupon"], b["coupon_error"]) == (off, "EVERY10", "")
    made = confirm(client, auth_headers, body, coupon="every10", total=b["total"])
    assert made.status_code == 201 and made.json()["coupon_code"] == "EVERY10"
    url = f"/api/admin/bookings/{made.json()['id']}"
    assert client.patch(url, headers=admin, json={"coupon_code": ""}).json()["discount"] == 0
    assert client.patch(url, headers=admin, json={"coupon_code": "EVERY10"}).json()["discount"] == off
    rice = client.post("/api/admin/products", headers=admin, json={"name": "Offer Rice", "price": 600, "unit": "1 kg"}).json()["id"]
    items = [{"product_id": rice, "quantity": 1}]
    s = client.post("/api/shopza/summary", json={"items": items, "coupon": "every10"}).json()
    assert (s["discount"], s["total"]) == (60, 540)
    order = client.post("/api/shopza/orders", headers=auth_headers, json={"items": items, "address": HOME, "coupon": "EVERY10", "payment_method": "cod", "total": 540}).json()
    assert client.post(f"/api/shopza/orders/{order['id']}/cancel", headers=auth_headers).json()["status"] == "cancelled"
    client.put(f"/api/admin/products/{rice}", headers=admin, json={"name": "Old offer rice", "price": 1, "is_active": False})
    client.put(f"/api/admin/offers/{o['id']}", headers=admin, json={**o, "is_active": False})
    assert "not active" in bill(client, auth_headers, body, coupon="EVERY10")["coupon_error"]
    client.delete(f"/api/admin/offers/{o['id']}", headers=admin)


def test_dates_and_same_code(client, auth_headers, admin, route):  # noqa: F811
    body, _ = route
    made = [make(client, admin, "OLDONE", valid_to="2020-01-01"), make(client, admin, "LATER1", valid_from="2999-01-01")]
    assert "expired" in bill(client, auth_headers, body, coupon="OLDONE")["coupon_error"]
    assert "starts on" in bill(client, auth_headers, body, coupon="LATER1")["coupon_error"]
    assert client.post("/api/offers/validate", json={"code": "oldone", "amount": 1000}).json()["valid"] is False
    c = {"code": "TWICE1", "title": "x", "discount_type": "fixed", "discount_value": 5}
    cid = client.post("/api/admin/coupons", headers=admin, json=c).json()["id"]
    assert client.post("/api/admin/offers", headers=admin, json={"code": "twice1", "title": "x", "discount_percent": 10}).status_code == 409
    client.delete(f"/api/admin/coupons/{cid}", headers=admin)
    for o in made:
        client.delete(f"/api/admin/offers/{o['id']}", headers=admin)
