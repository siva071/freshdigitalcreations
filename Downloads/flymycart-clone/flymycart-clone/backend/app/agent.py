"""AI support agent: Gemini decides which tool to use, this file runs it on our own database.

It only answers: no tool books, changes or cancels anything. Each tool calls the same functions as the website,
so prices, tracking and bookings are the real ones.
Needs GEMINI_API_KEY in the environment. Used by routers/chat.py.
"""
import json
import logging
import time

import httpx
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy.orm import Session

from . import knowledge
from .config import GEMINI_API_KEY, GEMINI_MODELS, SITE_URL
from .models import User
from .routers import bookings
from .schemas import QuoteIn
from .security import create_access_token
from .site import site

log = logging.getLogger("uvicorn.error")
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MAX_ROUNDS = 8
CALL_SECONDS = 15   # one Gemini call
TOTAL_SECONDS = 45  # one customer message


class AgentError(Exception):
    """Safe to show to the customer."""


# ---------- tools ----------
def track_shipment(db: Session, user: User | None, awb: str):
    return bookings.track(awb, db).model_dump(mode="json")


def get_quote(db: Session, user: User | None, **a):
    if a.get("shipment_type") == "domestic":
        if not all(str(a.get(k) or "").isdigit() and len(str(a[k])) == 6 for k in ("pickup_pincode", "delivery_pincode")):
            raise HTTPException(422, "Inside India, both pincodes are needed (6 digits each).")
    elif not str(a.get("destination_country") or "").strip():
        raise HTTPException(422, "The destination country is needed.")
    token = create_access_token(user.id) if user else None  # a vendor gets their discount
    return bookings.rate_quote(QuoteIn(**a), token, db).model_dump(mode="json")


def my_bookings(db: Session, user: User | None):
    if user is None:
        return "The customer is not signed in. Ask them to sign in on the website first."
    return [{"awb": b.awb, "status": b.status, "carrier": b.carrier, "to": b.destination_country or b.delivery_pincode,
             "weight_kg": b.weight_kg, "estimated_price": b.estimated_price, "booked_on": b.created_at.date().isoformat()}
            for b in bookings.my_bookings(user, db)[:10]]


def website_info(db: Session, user: User | None, topic: str, query: str = ""):
    return knowledge.website_info(db, topic, query)


FUNCTIONS = {f.__name__: f for f in (track_shipment, get_quote, website_info, my_bookings)}


def _tool(name: str, description: str, required: list[str], /, **fields):
    return {"type": "function", "name": name, "description": description,
            "parameters": {"type": "object", "required": required, "properties": {k: {"type": t, "description": d} for k, (t, d) in fields.items()}}}


_ROUTE = {
    "shipment_type": ("string", "international or domestic (inside India)"),
    "destination_country": ("string", "Full English country name, for international"),
    "pickup_pincode": ("string", "6 digits, for domestic"),
    "delivery_pincode": ("string", "6 digits, for domestic"),
    "weight_kg": ("number", "Weight in kg"),
    "length_cm": ("number", "Optional"), "width_cm": ("number", "Optional"), "height_cm": ("number", "Optional"),
}
TOOLS = [
    _tool("track_shipment", "Status and history of a shipment by its AWB number (starts with GBC).", ["awb"], awb=("string", "AWB number")),
    _tool("get_quote", "Price of each carrier for a parcel. Prices are estimates.", ["shipment_type", "weight_kg"], **_ROUTE),
    _tool("website_info", "Company information from the website: questions, guides, branches, offers, products and policies. Use it for every general question.",
          ["topic", "query"], topic=("string", f"One of: {', '.join(knowledge.TOPICS)}"), query=("string", "The customer's question in English keywords")),
    _tool("my_bookings", "The signed-in customer's own bookings.", []),
]


def _instructions(db: Session, user: User | None) -> str:
    s = site(db)
    return f"""You are the AI customer support agent of {s['name']}, a courier company in Bengaluru, India.
Always reply in simple English, short and polite. Use plain text without markdown.
Contact: phone {s['phone']}, email {s['email']}. Address: {s['shop_address']}.
The customer is {'signed in' if user else 'not signed in. They can track and get prices, but must sign in to see their bookings'}.
Use the tools for every price, status, delivery time and fact about the company. Never guess them. Always say that prices are estimates.
Answer general questions from website_info. When what you used has a link, end with that exact link. If it has no link, do not add one. Never write a link that no tool gave you, except these:
prices {SITE_URL}/shipping_rate (abroad) and {SITE_URL}/domestic-quote (inside India), tracking {SITE_URL}/track, sign in {SITE_URL}/signin.
Ask for missing details. Never make up a name, phone number, address or AWB number.
You only give information. You cannot book, change, cancel or refund anything, or pass on a complaint. Never say that you did.
To book, give the price page link. For a complaint or a change, give the contact details.
If the website does not answer the question, say so and give the contact details.
Only help with questions about this company's courier and shop services."""


# ---------- Gemini ----------
def _call(seconds: float, body: dict) -> dict:
    res = httpx.post(GEMINI_URL, json=body, timeout=seconds, headers={"x-goog-api-key": GEMINI_API_KEY})
    res.raise_for_status()
    return res.json()


def _ask(deadline: float, **body) -> dict:
    """Tries the next model when one is busy."""
    limited = False
    for model in GEMINI_MODELS:
        seconds = min(CALL_SECONDS, deadline - time.monotonic())
        if seconds < 2:
            break
        try:
            return _call(seconds, {"model": model, **body})
        except httpx.HTTPStatusError as e:
            code = e.response.status_code
            log.warning("Gemini %s answered %s: %s", model, code, e.response.text[:300])
            if code in (400, 401, 403):
                raise AgentError("The chat is not available right now. Please contact us by phone.")
            limited = limited or code == 429
        except httpx.HTTPError as e:
            log.warning("Gemini %s failed: %s", model, type(e).__name__)
    raise AgentError("The chat has reached its limit. Please try again later." if limited else "The chat is busy. Please try again in a moment.")


def _calls(reply: dict) -> list[dict]:
    return [s for s in reply.get("steps") or [] if s.get("type") == "function_call"]


def _text(reply: dict) -> str:
    return "".join(c.get("text", "") for s in reply.get("steps") or [] if s.get("type") == "model_output"
                   for c in s.get("content") or [] if c.get("type") == "text").strip()


def _run(db: Session, user: User | None, call: dict) -> tuple[object, bool]:
    try:
        return FUNCTIONS[call["name"]](db, user, **(call.get("arguments") or {})), False
    except HTTPException as e:
        return str(e.detail), True
    except (ValidationError, TypeError, KeyError):
        db.rollback()
        return "Some details are missing or wrong.", True


def _results(db: Session, user: User | None, calls: list[dict]) -> list[dict]:
    out = []
    for c in calls:
        value, bad = _run(db, user, c)
        out.append({"type": "function_result", "call_id": c["id"], "name": c["name"], "is_error": bad,
                    "result": [{"type": "text", "text": json.dumps(value, ensure_ascii=False)}]})
    return out


def message(db: Session, user: User | None, text: str, chat_id: str | None) -> dict:
    next_input = text
    deadline = time.monotonic() + TOTAL_SECONDS
    instructions = _instructions(db, user)
    for _ in range(MAX_ROUNDS):
        db.commit()  # give the database connection back while waiting for Gemini
        reply = _ask(deadline, input=next_input, tools=TOOLS, system_instruction=instructions,
                     **({"previous_interaction_id": chat_id} if chat_id else {}))
        chat_id, calls = reply["id"], _calls(reply)
        if not calls:
            return {"chat_id": chat_id, "text": knowledge.real_links(db, _text(reply)) or "Sorry, I could not answer that. Please ask again."}
        next_input = _results(db, user, calls)
    return {"chat_id": None, "text": "Sorry, I could not complete that. Please start again."}
