"""The AI agent on the real tables. Gemini itself is replaced by a script."""
import json

import httpx
import pytest

from app import agent
from app.routers import chat


@pytest.fixture
def gemini(monkeypatch):
    monkeypatch.setattr(chat, "GEMINI_API_KEY", "x")
    chat._seen.clear()
    box = {"script": [], "sent": [], "count": 0, "saved": {}}

    def call(seconds, body=None, chat_id=""):
        if body is None:
            return box["saved"][chat_id]
        box["sent"].append(body)
        step = box["script"].pop(0)
        if isinstance(step, int):
            raise httpx.HTTPStatusError("x", request=httpx.Request("POST", agent.GEMINI_URL), response=httpx.Response(step, text="x"))
        box["count"] += 1
        steps = [{"type": "model_output", "content": [{"type": "text", "text": step}]}] if isinstance(step, str) else [
            {"type": "function_call", "id": "c1", "name": step[0], "arguments": step[1]}]
        reply = {"id": f"i{box['count']}", "steps": steps}
        box["saved"][reply["id"]] = reply
        return reply
    monkeypatch.setattr(agent, "_call", call)
    return box


def result(box):
    r = box["sent"][-1]["input"][0]
    return json.loads(r["result"][0]["text"]), r["is_error"]


def test_not_set_up(client):
    assert client.get("/api/chat").json() == {"ready": False}
    assert client.post("/api/chat", json={"message": "hi"}).status_code == 503


def test_quote_is_the_website_price(client, gemini):
    gemini["script"] = [("get_quote", {"shipment_type": "international", "destination_country": "Canada", "weight_kg": 2}), "Here are the prices"]
    r = client.post("/api/chat", json={"message": "2 kg to Canada?"})
    assert r.json()["text"] == "Here are the prices"
    site = client.post("/api/rates/quote", json={"destination_country": "Canada", "weight_kg": 2}).json()
    assert result(gemini)[0]["quotes"] == site["quotes"]
    gemini["script"] = [("get_quote", {"shipment_type": "domestic", "weight_kg": 2}), "ok"]
    client.post("/api/chat", json={"message": "x"})
    assert result(gemini)[1] is True


def test_track_and_own_bookings(client, gemini, auth_headers):
    booked = client.post("/api/bookings", json={"destination_country": "Canada", "weight_kg": 2, "carrier": "UPS Worldwide"}, headers=auth_headers).json()
    gemini["script"] = [("track_shipment", {"awb": booked["awb"]}), "On its way"]
    r = client.post("/api/chat", json={"message": "where"}).json()
    assert result(gemini)[0]["status"] == "booked"
    gemini["script"] = [("my_bookings", {}), "Here"]
    client.post("/api/chat", json={"message": "mine", "chat_id": r["chat_id"]}, headers=auth_headers)
    assert booked["awb"] in [b["awb"] for b in result(gemini)[0]]
    assert gemini["sent"][-2]["previous_interaction_id"] == r["chat_id"]
    gemini["script"] = [("my_bookings", {}), "Sign in"]
    client.post("/api/chat", json={"message": "mine"})
    assert "not signed in" in result(gemini)[0]


BOOK = {"shipment_type": "international", "destination_country": "Canada", "weight_kg": 2, "carrier": "UPS Worldwide", "phone": "9000000009",
        "pickup_address": "1 Test Street, Bengaluru", "receiver_name": "Asha", "receiver_address": "2 Test Road, Toronto"}


def start(client, gemini, tool, args, headers=None):
    """The AI wants to run an action. Returns the reply to the customer."""
    gemini["script"] = [(tool, args), "told"]
    return client.post("/api/chat", json={"message": "x"}, headers=headers).json()


def confirm(client, gemini, reply, headers=None, yes=True):
    gemini["script"] = ["done"]
    client.post("/api/chat", json={"approved": yes, "chat_id": reply["chat_id"]}, headers=headers)
    return result(gemini)


def mine(client, headers):
    return client.get("/api/bookings", headers=headers).json()


def new_booking(client, gemini, headers):
    """Different weight each time, so it is not taken for a double click"""
    weight = 2 + len(mine(client, headers))
    return confirm(client, gemini, start(client, gemini, "book_shipment", {**BOOK, "weight_kg": weight}, headers), headers)[0]["awb"]


@pytest.fixture
def other(client):
    r = client.post("/api/auth/signup", json={"name": "Other", "email": f"other{len(client.get('/api/offers').text)}{id(object())}@test.in", "password": "secret123"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_book_only_after_confirm(client, gemini, auth_headers):
    before = len(mine(client, auth_headers))
    r = start(client, gemini, "book_shipment", BOOK, auth_headers)
    assert r["pending"][0]["details"]["estimated_price"].startswith("₹")
    assert len(mine(client, auth_headers)) == before
    assert "declined" in confirm(client, gemini, r, auth_headers, yes=False)[0]
    assert len(mine(client, auth_headers)) == before
    awb = confirm(client, gemini, r, auth_headers)[0]["awb"]
    # A double click while Gemini is down: one booking, and the customer still gets the AWB
    gemini["script"] = [503, 503, 503]
    again = client.post("/api/chat", json={"approved": True, "chat_id": r["chat_id"]}, headers=auth_headers).json()
    assert awb in again["text"]
    assert len(mine(client, auth_headers)) == before + 1


def test_problems_are_found_before_the_confirm_card(client, gemini, auth_headers):
    for bad in ({"carrier": "Nobody"}, {"phone": "12"}, {"receiver_name": " "}, {"destination_country": ""}, {"weight_kg": -1}):
        r = start(client, gemini, "book_shipment", {**BOOK, **bad}, auth_headers)
        assert r["text"] == "told" and result(gemini)[1] is True, bad


def test_guest_cannot_book_change_or_cancel(client, gemini, auth_headers):
    awb = new_booking(client, gemini, auth_headers)
    for tool, args in (("book_shipment", BOOK), ("cancel_booking", {"awb": awb}), ("change_booking", {"awb": awb, "phone": "9111111111"})):
        assert start(client, gemini, tool, args)["text"] == "told"
        assert "sign in" in result(gemini)[0]


def test_change_and_cancel_own_booking(client, gemini, auth_headers):
    awb = new_booking(client, gemini, auth_headers)
    r = start(client, gemini, "change_booking", {"awb": awb, "receiver_address": "9 New Road, Ottawa"}, auth_headers)
    assert r["pending"][0]["details"] == {"awb": awb, "new_receiver_address": "9 New Road, Ottawa"}
    assert confirm(client, gemini, r, auth_headers)[1] is False
    assert "Ottawa" not in client.get(f"/api/track/{awb}").text  # tracking is public
    for field, value in (("carrier", "DHL Express"), ("estimated_price", 1), ("weight_kg", 1), ("status", "delivered")):
        start(client, gemini, "change_booking", {"awb": awb, field: value}, auth_headers)
        assert result(gemini)[1] is True
    r = start(client, gemini, "cancel_booking", {"awb": awb}, auth_headers)
    assert client.get(f"/api/track/{awb}").json()["status"] != "cancelled"
    confirm(client, gemini, r, auth_headers)
    assert client.get(f"/api/track/{awb}").json()["status"] == "cancelled"
    events = len(client.get(f"/api/track/{awb}").json()["events"])
    confirm(client, gemini, r, auth_headers)
    assert len(client.get(f"/api/track/{awb}").json()["events"]) == events


def test_other_customers_are_safe(client, gemini, auth_headers, other):
    awb = new_booking(client, gemini, auth_headers)
    start(client, gemini, "cancel_booking", {"awb": awb}, other)
    assert result(gemini)[1] is True
    # Someone else answers this customer's Confirm card
    r = start(client, gemini, "cancel_booking", {"awb": awb}, auth_headers)
    assert confirm(client, gemini, r, other)[1] is True
    assert client.get(f"/api/track/{awb}").json()["status"] != "cancelled"


def test_nothing_changes_after_pickup_or_payment(client, gemini, auth_headers):
    token = client.post("/api/admin/login", json={"email": "admin@test.in", "password": "admin-pass-123"}).json()
    admin = {"Authorization": f"Bearer {token.get('token') or token.get('access_token')}"}
    for change in ({"status": "picked_up"}, {"payment_status": "paid"}):
        awb = new_booking(client, gemini, auth_headers)
        r = start(client, gemini, "cancel_booking", {"awb": awb}, auth_headers)  # the card is open
        number = next(b["id"] for b in mine(client, auth_headers) if b["awb"] == awb)
        done = client.patch(f"/api/admin/bookings/{number}", json=change, headers=admin)
        assert done.status_code == 200, done.text
        assert confirm(client, gemini, r, auth_headers)[1] is True
        assert client.get(f"/api/track/{awb}").json()["status"] != "cancelled"


def test_complaint_reaches_the_admin(client, gemini):
    token = client.post("/api/admin/login", json={"email": "admin@test.in", "password": "admin-pass-123"}).json()
    admin = {"Authorization": f"Bearer {token.get('token') or token.get('access_token')}"}
    r = start(client, gemini, "send_complaint", {"name": "Ravi", "phone": "9000000008", "subject": "Late", "message": "Parcel is late"})
    confirm(client, gemini, r)
    confirm(client, gemini, r)
    assert client.get("/api/admin/enquiries", headers=admin).text.count("Parcel is late") == 1


def test_wrong_details_and_busy(client, gemini):
    gemini["script"] = [("track_shipment", {"awb": "NOPE"}), "Not found"]
    client.post("/api/chat", json={"message": "x"})
    assert result(gemini)[1] is True
    gemini["script"] = [503, "second model"]
    assert client.post("/api/chat", json={"message": "x"}).json()["text"] == "second model"
    gemini["script"] = [429, 429, 429]
    assert client.post("/api/chat", json={"message": "x"}).status_code == 503
    assert client.post("/api/chat", json={"message": " "}).status_code == 422
    assert client.post("/api/chat", json={"message": "x", "chat_id": "../x"}).status_code == 422
    assert client.post("/api/chat", json={"approved": True}).status_code == 422
    gemini["script"] = ["hello"]
    plain = client.post("/api/chat", json={"message": "hi"}).json()
    assert client.post("/api/chat", json={"approved": True, "chat_id": plain["chat_id"]}).status_code == 503


def test_limit(client, gemini):
    gemini["script"] = ["ok"] * 20
    codes = [client.post("/api/chat", json={"message": "x"}).status_code for _ in range(21)]
    assert codes == [200] * 20 + [429]


def ask(client, gemini, topic, query):
    gemini["script"] = [("website_info", {"topic": topic, "query": query}), "ok"]
    client.post("/api/chat", json={"message": "x"})
    value, bad = result(gemini)
    assert not bad
    return value


def test_answers_use_the_admin_panel(client, gemini):
    token = client.post("/api/admin/login", json={"email": "admin@test.in", "password": "admin-pass-123"}).json()
    admin = {"Authorization": f"Bearer {token.get('token') or token.get('access_token')}"}
    page = {"title": "Sending pickles to Japan", "slug": "chat-pickles-japan", "content": "<style>x</style>## Rules\nPickles to Japan need a **food label**.", "status": "draft"}
    made = client.post("/api/admin/seo-pages", json=page, headers=admin)
    assert made.status_code == 201, made.text
    drafts = [p["link"] for p in ask(client, gemini, "questions", "pickles Japan")["pages"]]
    assert not [link for link in drafts if link.endswith("/seo/chat-pickles-japan")]  # a draft stays private
    client.put(f"/api/admin/seo-pages/{made.json()['id']}", json={**page, "status": "published"}, headers=admin)
    hit = ask(client, gemini, "questions", "pickles Japan")["pages"][0]
    assert hit["link"].endswith("/seo/chat-pickles-japan") and "need a food label" in hit["text"]
    assert ask(client, gemini, "questions", "homemade pickles")["questions"][0]["question"].startswith("Can I send homemade")
    assert len(ask(client, gemini, "branches", "")["branches"]) == 7
    row = client.post("/api/admin/rows/faq", json={"question": "Do you open on Sunday?", "answer": "Yes, until 2 pm."}, headers=admin)
    assert row.status_code == 201, row.text
    assert [f["answer"] for f in ask(client, gemini, "questions", "Sunday")["questions"]] == ["Yes, until 2 pm."]
    client.delete(f"/api/admin/rows/faq/{row.json()['id']}", headers=admin)
    client.delete(f"/api/admin/seo-pages/{made.json()['id']}", headers=admin)
    for topic in ("services", "offers", "products", "policies", "nonsense"):
        ask(client, gemini, topic, "sweets")


def test_test_page(client):
    r = client.get("/api/chat/test")
    assert r.status_code == 200 and "Test the AI agent" in r.text and r.headers["x-robots-tag"] == "noindex"


def test_invented_links_are_removed(client, gemini):
    site = "https://flymycart-clone.vercel.app"
    slug = client.get("/api/seo-pages").json()[0]["slug"]
    good = f"Prices: {site}/shipping_rate. Guide: {site}/seo/{slug}"
    gemini["script"] = [f"{good} {site}/contact {site}/seo/no-such-page"]
    assert client.post("/api/chat", json={"message": "x"}).json()["text"] == good
