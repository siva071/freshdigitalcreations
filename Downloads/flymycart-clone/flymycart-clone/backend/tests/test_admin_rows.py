"""Zones, rates, vendors, reserved IDs and website content from the admin panel."""
import pytest

from test_admin_extra import book, sign_in


@pytest.fixture
def admin(client):
    yield (h := sign_in(client))
    from app.rows import KINDS
    for kind in KINDS:
        client.post(f"/api/admin/rows/{kind}/delete", headers=h, json={"all": True})


def add(client, admin, kind, **row):
    r = client.post(f"/api/admin/rows/{kind}", headers=admin, json=row)
    assert r.status_code == 201, r.text
    return r.json()


def prices(client, headers=None, **body):
    r = client.post("/api/rates/quote", headers=headers or {}, json={"weight_kg": 2, **body})
    assert r.status_code == 200, r.text
    return {q["carrier"]: q["price"] for q in r.json()["quotes"]}


def test_needs_admin(client, auth_headers):
    for path in ("rows/zone", "vendors", "site", "slider", "reserved-tracking", "domestic-leads", "domestic-settings"):
        assert client.get(f"/api/admin/{path}").status_code == 401
        assert client.get(f"/api/admin/{path}", headers=auth_headers).status_code == 401


def test_new_zone_shows_on_website_and_sets_price(client, admin):
    assert "Bhutan" not in client.get("/api/site-content").json()["countries"]
    zone = add(client, admin, "zone", country="Bhutan", zone="b", order=1)
    assert client.get("/api/site-content").json()["countries"] == ["Bhutan"]
    assert len(prices(client, destination_country="Bhutan")) == 4  # backup prices until the zone has rates
    for w, p in ((1, 900), (2, 1500), (5, 3000)):
        add(client, admin, "zone_rate", zone="B", carrier="DHL", service="Express", weight=w, price=p)
    assert prices(client, destination_country="bhutan ") == {"DHL Express": 1500}
    assert prices(client, destination_country="Bhutan", weight_kg=2.1) == {"DHL Express": 3000}
    add(client, admin, "zone", country="USA", zone="B")
    assert prices(client, destination_country="United States") == {"DHL Express": 1500}
    dup = client.post("/api/admin/rows/zone", headers=admin, json={"country": "bhutan", "zone": "C"})
    assert dup.status_code == 409
    client.put(f"/api/admin/rows/zone/{zone['id']}", headers=admin, json={**zone, "active": False})
    c = client.get("/api/site-content").json()
    assert c["countries"] == ["USA"] and c["countries_off"] == ["Bhutan"]
    assert client.post("/api/rates/quote", json={"destination_country": "Bhutan", "weight_kg": 1}).status_code == 409


def test_starter_zones_keep_prices(client, admin):
    before = prices(client, destination_country="United States")
    made = client.post("/api/admin/zones/starter", headers=admin).json()
    assert made["zones"] == 15 and made["rates"] > 1000
    after = prices(client, destination_country="United States")
    assert before.keys() == after.keys() and all(abs(before[k] - after[k]) <= 1 for k in before)
    assert client.post("/api/admin/zones/starter", headers=admin).status_code == 409


def test_upload_is_all_or_nothing_and_adjust(client, admin):
    good = {"carrier": "UPS", "country": "Nepal", "weight_min": "0", "weight_max": "5", "price": "1000"}
    bad = client.post("/api/admin/rows/intl_rate/import", headers=admin, json={"rows": [good, {**good, "price": "abc"}]})
    assert bad.status_code == 422 and bad.json()["detail"].startswith("Row 2, price")
    assert client.get("/api/admin/rows/intl_rate", headers=admin).json()["total"] == 0
    assert client.post("/api/admin/rows/intl_rate/import", headers=admin, json={"rows": [good]}).json() == {"added": 1}
    client.post("/api/admin/rows/intl_rate/adjust", headers=admin, json={"percent": 10, "all": True})
    assert prices(client, destination_country="Nepal") == {"UPS": 1100}
    assert client.post("/api/admin/rows/intl_rate/delete", headers=admin, json={}).status_code == 422


def test_domestic_price_uses_area_fuel_and_gst(client, admin):
    add(client, admin, "pincode", start=560001, end=560099, state="Karnataka - Metro/Tier1")
    add(client, admin, "pincode", start=110250, end=110498, state="Delhi - Urban")
    rate = dict(carrier="Delhivery", service="Standard Delivery", weight_max=10, base_rate=20)
    add(client, admin, "domestic_rate", from_area="Metro/Tier1", to_area="Urban", **rate)
    route = dict(shipment_type="domestic", pickup_pincode="560001", delivery_pincode="110300")
    assert prices(client, **route, weight_kg=1.2) == {"Delhivery Standard Delivery": round(20 * 1.5 * 1.51 * 1.18)}
    add(client, admin, "domestic_rate", from_area="560001-560050", to_area="Urban", **{**rate, "base_rate": 10}, fuel=0, gst=0)
    assert prices(client, **route, weight_kg=2) == {"Delhivery Standard Delivery": 20}
    off = add(client, admin, "domestic_carrier", name="Delhivery", active=False)
    assert prices(client, **route) == {}
    client.post("/api/admin/rows/domestic_carrier/delete", headers=admin, json={"ids": [off["id"]]})
    lead = client.get("/api/admin/domestic-leads", headers=admin).json()[0]
    assert lead["route"] == ["560001", "110300"]
    assert client.patch(f"/api/admin/quote-requests/{lead['id']}", headers=admin, json={"contacted": True}).json()["status"] == "contacted"


def test_vendor_discount_and_switch_off(client, admin):
    v = {"name": "Asha", "company": "Asha Exports", "email": "asha@test.in", "password": "secret123", "discount": 10}
    assert client.post("/api/admin/vendors", headers=admin, json=v).status_code == 201
    assert client.post("/api/admin/vendors", headers=admin, json=v).status_code == 409
    login = lambda: client.post("/api/auth/login", json={"email": v["email"], "password": v["password"]})  # noqa: E731
    h = {"Authorization": f"Bearer {login().json()['access_token']}"}
    full, mine = prices(client, destination_country="Canada"), prices(client, h, destination_country="Canada")
    assert all(abs(mine[k] - full[k] * .9) <= 1 for k in full)
    b = book(client, h)
    assert b["estimated_price"] == mine["UPS Worldwide"]
    row = client.get("/api/admin/vendors", headers=admin).json()[0]
    assert row["bookings"] == 1 and row["revenue"] == b["estimated_price"]
    client.put(f"/api/admin/vendors/{row['id']}", headers=admin, json={**v, "active": False})
    assert prices(client, h, destination_country="Canada") == full
    uid = next(u["id"] for u in client.get("/api/admin/users", headers=admin).json() if u["email"] == v["email"])
    client.patch(f"/api/admin/users/{uid}", headers=admin, json={"is_active": False})
    assert login().status_code == 403 and client.get("/api/auth/me", headers=h).status_code == 401


def test_reserved_id_moves_to_booking(client, admin, auth_headers):
    ids = client.post("/api/admin/reserved-tracking", headers=admin, json={"count": 3}).json()["ids"]
    assert len(set(ids)) == 3 and all(i.startswith("GBC") for i in ids)
    url = f"/api/admin/bookings/{book(client, auth_headers)['id']}"
    assert client.patch(url, headers=admin, json={"reserved_awb": ids[0]}).json()["awb"] == ids[0]
    assert client.get(f"/api/track/{ids[0]}").status_code == 200
    other = f"/api/admin/bookings/{book(client, auth_headers)['id']}"
    assert client.patch(other, headers=admin, json={"reserved_awb": ids[0]}).status_code == 409
    used = next(r for r in client.get("/api/admin/reserved-tracking", headers=admin).json() if r["awb"] == ids[0])
    assert used["status"] == "used"


def test_site_name_content_and_unsafe_links(client, admin):
    page = client.get("/api/seo-pages").json()[0]["slug"]
    assert "FlyMyCart" not in client.get(f"/seo/{page}").text
    try:
        client.put("/api/admin/site", headers=admin, json={"name": "Globe Courier India"})
        text = client.get(f"/seo/{page}").text
        assert "Globe Courier India" in text and "India India" not in text
        assert client.get("/api/site-content").json()["site"]["name"] == "Globe Courier India"
    finally:
        client.put("/api/admin/site", headers=admin, json={"name": "Globe Courier"})
    for link in ("javascript:alert(1)", "//evil.test", "data:text/html,x"):
        r = client.post("/api/admin/rows/banner", headers=admin, json={"title": "x", "image": "/a.png", "link": link})
        assert r.status_code == 422, link
    a, b = (add(client, admin, "review", name=n, text="Good", rating=5) for n in "AB")
    client.post(f"/api/admin/rows/review/{b['id']}/move", headers=admin, json={"up": True})
    client.put(f"/api/admin/rows/review/{a['id']}", headers=admin, json={**a, "active": False})
    assert [r["name"] for r in client.get("/api/site-content").json()["review"]] == ["B"]


def test_home_sections_pages_and_colours(client, admin):
    url = "/api/admin"
    assert client.get("/api/site-content").json()["home"] is None
    ok = [{"key": "faq", "on": False}, {"key": "services", "title": "Hello"}]
    assert client.put(f"{url}/home", headers=admin, json={"sections": ok}).status_code == 200
    assert client.put(f"{url}/home", headers=admin, json={"sections": [ok[0], ok[0]]}).status_code == 422
    assert client.put(f"{url}/pages/terms", headers=admin, json={"title": "Terms", "text": "Our rules"}).status_code == 200
    assert client.put(f"{url}/pages/nope", headers=admin, json={"title": "x"}).status_code == 422
    assert client.put(f"{url}/site", headers=admin, json={"color_main": "red"}).status_code == 422
    c = client.get("/api/site-content").json()
    assert [s["key"] for s in c["home"]] == ["faq", "services"] and c["pages"]["terms"]["text"] == "Our rules"
    assert client.put(f"{url}/home", json={"sections": ok}).status_code == 401


def test_all_colours_and_shop_name(client, admin):
    url = "/api/admin"
    assert client.put(f"{url}/site", headers=admin, json={"color_card": "#101010", "color_head": "", "shop_name": "ShopGlobe Plus"}).status_code == 200
    assert client.put(f"{url}/site", headers=admin, json={"color_card": ""}).status_code == 422
    assert client.put(f"{url}/pages/vendor", headers=admin, json={"colors": {"bg": "#eeffee"}}).status_code == 200
    assert client.put(f"{url}/pages/vendor", headers=admin, json={"colors": {"bg": "url(x)"}}).status_code == 422
    c = client.get("/api/site-content").json()
    assert c["site"]["color_card"] == "#101010" and c["pages"]["vendor"]["colors"] == {"bg": "#eeffee"}
    from app.site import rename
    assert rename("Shopza by FlyMyCart, ShopGlobe Plus", c["site"]) == "ShopGlobe Plus by Globe Courier, ShopGlobe Plus"
    client.put(f"{url}/site", headers=admin, json={"shop_name": "ShopGlobe", "color_card": "#ffffff"})
