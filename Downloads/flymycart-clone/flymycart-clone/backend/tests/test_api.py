"""End-to-end API tests: auth, quote, booking+tracking, Shopza, offers, vendor."""


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}
    assert client.get("/").status_code == 200


def test_signup_login_me(client, auth_headers):
    # duplicate signup rejected
    r = client.post("/api/auth/signup", json={
        "name": "Dup", "email": "user@test.in", "password": "secret123"})
    assert r.status_code == 409
    # wrong password rejected
    r = client.post("/api/auth/login", json={"email": "user@test.in", "password": "wrong-pass"})
    assert r.status_code == 401
    # correct login + /me
    r = client.post("/api/auth/login", json={"email": "user@test.in", "password": "secret123"})
    assert r.status_code == 200 and r.json()["user"]["email"] == "user@test.in"
    me = client.get("/api/auth/me", headers=auth_headers)
    assert me.status_code == 200 and me.json()["name"] == "Test User"
    # no token -> 401
    assert client.get("/api/auth/me").status_code == 401
    # update profile
    r = client.put("/api/auth/me", headers=auth_headers, json={"phone": "9000000001"})
    assert r.json()["phone"] == "9000000001"


def test_addresses_crud(client, auth_headers):
    r = client.post("/api/addresses", headers=auth_headers, json={
        "full_name": "Test User", "line1": "28, RHB Pearl", "city": "Bengaluru",
        "pincode": "560043", "is_default": True})
    assert r.status_code == 201
    addr_id = r.json()["id"]
    assert len(client.get("/api/addresses", headers=auth_headers).json()) == 1
    r = client.put(f"/api/addresses/{addr_id}", headers=auth_headers, json={
        "full_name": "Test User", "line1": "New line", "city": "Bengaluru"})
    assert r.json()["line1"] == "New line"
    assert client.delete(f"/api/addresses/{addr_id}", headers=auth_headers).status_code == 204
    assert client.get("/api/addresses", headers=auth_headers).json() == []


def test_rate_quote_estimate(client):
    r = client.post("/api/rates/quote", json={
        "shipment_type": "international", "destination_country": "United States",
        "category": "Food Items", "weight_kg": 2,
        "length_cm": 40, "width_cm": 30, "height_cm": 20})
    assert r.status_code == 200
    body = r.json()
    assert body["estimate"] is True and "not connected" in body["note"]
    assert body["dimensional_weight_kg"] == 4.8  # 40*30*20/5000
    assert body["chargeable_weight_kg"] == 4.8
    carriers = {q["carrier"]: q["price"] for q in body["quotes"]}
    assert carriers["UPS Worldwide"] == round(4.8 * 780)
    assert set(carriers) == {"DHL Express", "FedEx Priority", "UPS Worldwide", "Aramex Priority"}
    # domestic + min billing weight
    r = client.post("/api/rates/quote", json={
        "shipment_type": "domestic", "pickup_pincode": "560043",
        "delivery_pincode": "110001", "weight_kg": 0.2})
    assert r.json()["chargeable_weight_kg"] == 0.5


def test_booking_and_tracking_flow(client, auth_headers):
    # booking needs auth
    payload = {"shipment_type": "international", "carrier": "FedEx Priority",
               "category": "Food Items", "destination_country": "United States",
               "weight_kg": 2, "phone": "9876543210"}
    assert client.post("/api/bookings", json=payload).status_code == 401
    r = client.post("/api/bookings", headers=auth_headers, json=payload)
    assert r.status_code == 201, r.text
    booking = r.json()
    assert booking["awb"].startswith("GBC") and booking["status"] == "booked"
    assert booking["estimated_price"] == round(2 * 780 * 1.08)
    assert [e["status"] for e in booking["events"]] == ["booked", "pickup_scheduled"]
    # my bookings + detail
    assert any(b["id"] == booking["id"]
               for b in client.get("/api/bookings", headers=auth_headers).json())
    assert client.get(f"/api/bookings/{booking['id']}",
                      headers=auth_headers).json()["awb"] == booking["awb"]
    # public tracking works, unknown AWB is a real 404 (no fake timeline)
    t = client.get(f"/api/track/{booking['awb']}")
    assert t.status_code == 200 and t.json()["status"] == "booked"
    assert len(t.json()["events"]) == 2
    missing = client.get("/api/track/FMC0000000000")
    assert missing.status_code == 404 and "No shipment found" in missing.json()["detail"]


def test_shopza_products_and_order_total(client, auth_headers):
    products = client.get("/api/shopza/products").json()
    assert len(products) == 4
    kaju = next(p for p in products if p["name"] == "Kaju Katli")
    assert kaju["price"] == 127
    r = client.post("/api/shopza/orders", headers=auth_headers, json={
        "items": [{"product_id": kaju["id"], "quantity": 2}],
        "payment_method": "whatsapp", "delivery_country": "United States"})
    assert r.status_code == 201, r.text
    order = r.json()
    assert order["total"] == 254 and order["payment_status"] == "pending"
    assert order["items"][0]["product_name"] == "Kaju Katli"
    assert any(o["id"] == order["id"]
               for o in client.get("/api/shopza/orders", headers=auth_headers).json())
    # bad product + guest order rejected
    assert client.post("/api/shopza/orders", headers=auth_headers,
                       json={"items": [{"product_id": 9999, "quantity": 1}]}).status_code == 404
    assert client.post("/api/shopza/orders",
                       json={"items": [{"product_id": kaju["id"], "quantity": 1}]}).status_code == 401


def test_offers_validate(client):
    offers = client.get("/api/offers").json()
    assert any(o["code"] == "XMAS15" and o["discount_percent"] == 15 for o in offers)
    # XMAS15 is only valid 1-31 Dec 2026, so outside that window it must say so;
    # inside the window the discount math must be right. Either way: no crash.
    r = client.post("/api/offers/validate", json={"code": "xmas15", "amount": 1000}).json()
    if r["valid"]:
        assert r["discount_amount"] == 150 and r["final_amount"] == 850
    else:
        assert "valid from 2026-12-01" in r["message"]
    bad = client.post("/api/offers/validate", json={"code": "NOPE", "amount": 1000}).json()
    assert bad["valid"] is False


def test_vendor_apply_and_admin_list(client, auth_headers):
    r = client.post("/api/vendor/apply", json={
        "business_name": "Test Sweets", "contact_name": "Vendor One",
        "email": "vendor@test.in", "phone": "9876543210", "city": "Bengaluru"})
    assert r.status_code == 201 and r.json()["id"]
    # normal user cannot list applications
    assert client.get("/api/vendor/applications", headers=auth_headers).status_code == 403
    # seeded admin (from env) can
    login = client.post("/api/auth/login",
                        json={"email": "admin@test.in", "password": "admin-pass-123"})
    assert login.status_code == 200 and login.json()["user"]["is_admin"] is True
    admin_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    apps = client.get("/api/vendor/applications", headers=admin_headers).json()
    assert any(a["business_name"] == "Test Sweets" for a in apps)


def test_enquiry(client):
    r = client.post("/api/enquiries", json={
        "name": "Test User", "phone": "9876543210",
        "subject": "Bulk shipping", "message": "Need a quote for 50 kg to Dubai."})
    assert r.status_code == 201 and r.json()["id"]
