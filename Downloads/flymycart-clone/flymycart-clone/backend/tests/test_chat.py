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
    box = {"script": [], "sent": [], "count": 0}

    def call(seconds, body):
        box["sent"].append(body)
        step = box["script"].pop(0)
        if isinstance(step, int):
            raise httpx.HTTPStatusError("x", request=httpx.Request("POST", agent.GEMINI_URL), response=httpx.Response(step, text="x"))
        box["count"] += 1
        steps = [{"type": "model_output", "content": [{"type": "text", "text": step}]}] if isinstance(step, str) else [
            {"type": "function_call", "id": "c1", "name": step[0], "arguments": step[1]}]
        return {"id": f"i{box['count']}", "steps": steps}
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


def test_it_only_answers(client, gemini, auth_headers):
    assert set(agent.FUNCTIONS) == {t["name"] for t in agent.TOOLS} == {"track_shipment", "get_quote", "website_info", "my_bookings"}
    before = len(client.get("/api/bookings", headers=auth_headers).json())
    gemini["script"] = [("book_shipment", {"destination_country": "Canada", "weight_kg": 2}), "I cannot book"]
    client.post("/api/chat", json={"message": "book"}, headers=auth_headers)
    assert result(gemini)[1] is True
    assert len(client.get("/api/bookings", headers=auth_headers).json()) == before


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
