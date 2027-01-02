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
    box = {"script": [], "sent": [], "saved": {}}

    def call(method, url, seconds, body=None):
        if method == "GET":
            return box["saved"][url.rsplit("/", 1)[1]]
        box["sent"].append(body)
        step = box["script"].pop(0)
        if isinstance(step, int):
            raise httpx.HTTPStatusError("x", request=httpx.Request("POST", url), response=httpx.Response(step, text="x"))
        n = f"i{len(box['saved']) + 1}"
        steps = [{"type": "model_output", "content": [{"type": "text", "text": step}]}] if isinstance(step, str) else [
            {"type": "function_call", "id": "c1", "name": step[0], "arguments": step[1]}]
        box["saved"][n] = {"id": n, "steps": steps}
        return box["saved"][n]
    monkeypatch.setattr(agent, "_call", call)
    return box


def result(box):
    r = box["sent"][-1]["input"][0]
    return json.loads(r["result"][0]["text"]), r["is_error"]


BOOK = {"shipment_type": "international", "destination_country": "Canada", "weight_kg": 2, "carrier": "UPS Worldwide", "phone": "9000000009",
        "pickup_address": "1 Test Street, Bengaluru", "receiver_name": "Asha", "receiver_address": "2 Test Road, Toronto"}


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


def test_book_confirm_then_track(client, gemini, auth_headers):
    before = len(client.get("/api/bookings", headers=auth_headers).json())
    gemini["script"] = [("book_shipment", BOOK)]
    r = client.post("/api/chat", json={"message": "book"}, headers=auth_headers).json()
    assert r["pending"][0]["details"]["receiver_name"] == "Asha"
    assert len(client.get("/api/bookings", headers=auth_headers).json()) == before  # nothing saved before the yes
    gemini["script"] = ["No problem"]
    client.post("/api/chat", json={"approved": False, "chat_id": r["chat_id"]}, headers=auth_headers)
    assert len(client.get("/api/bookings", headers=auth_headers).json()) == before
    gemini["script"] = ["Booked"]
    client.post("/api/chat", json={"approved": True, "chat_id": r["chat_id"]}, headers=auth_headers)
    awb = result(gemini)[0]["awb"]
    # A double click, with Gemini down: same booking, and the customer still gets the AWB
    gemini["script"] = [503, 503, 503]
    again = client.post("/api/chat", json={"approved": True, "chat_id": r["chat_id"]}, headers=auth_headers).json()
    assert awb in again["text"]
    assert len(client.get("/api/bookings", headers=auth_headers).json()) == before + 1
    gemini["script"] = [("track_shipment", {"awb": awb}), "On its way"]
    client.post("/api/chat", json={"message": "where"})
    assert result(gemini)[0]["status"] == "booked"


def test_guest_cannot_book_or_list(client, gemini):
    gemini["script"] = [("my_bookings", {}), "Sign in", ("book_shipment", BOOK), "Sign in"]
    client.post("/api/chat", json={"message": "my bookings"})
    assert "not signed in" in result(gemini)[0]
    r = client.post("/api/chat", json={"message": "book"}).json()
    client.post("/api/chat", json={"approved": True, "chat_id": r["chat_id"]})
    assert "sign in" in result(gemini)[0]


def test_enquiry_reaches_admin(client, gemini):
    gemini["script"] = [("send_enquiry", {"name": "Ravi", "phone": "9000000008", "subject": "Late", "message": "Parcel is late"}), "Sent"]
    r = client.post("/api/chat", json={"message": "complain"}).json()
    client.post("/api/chat", json={"approved": True, "chat_id": r["chat_id"]})
    assert result(gemini)[0]["enquiry_id"]


def test_wrong_details_and_busy(client, gemini, auth_headers):
    gemini["script"] = [("book_shipment", {**BOOK, "carrier": "Nobody"}), "Pick a carrier"]
    r = client.post("/api/chat", json={"message": "book"}, headers=auth_headers).json()
    client.post("/api/chat", json={"approved": True, "chat_id": r["chat_id"]}, headers=auth_headers)
    assert result(gemini)[1] is True
    gemini["script"] = [("track_shipment", {"awb": "NOPE"}), "Not found"]
    client.post("/api/chat", json={"message": "x"})
    assert result(gemini)[1] is True
    gemini["script"] = [503, "second model"]
    assert client.post("/api/chat", json={"message": "x"}).json()["text"] == "second model"
    gemini["script"] = [429, 429, 429]
    assert client.post("/api/chat", json={"message": "x"}).status_code == 503
    assert client.post("/api/chat", json={"message": " "}).status_code == 422
    assert client.post("/api/chat", json={"approved": True, "chat_id": "../x"}).status_code == 422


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
