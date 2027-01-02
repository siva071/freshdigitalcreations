"""AI support agent: Gemini decides which tool to use, this file runs it on our own database.

Each tool calls the same functions as the website, so prices, AWB numbers and bookings are the real ones.
Needs GEMINI_API_KEY in the environment. Used by routers/chat.py.
"""
import json
import logging
import time
from datetime import datetime, timedelta, timezone

import httpx
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import knowledge
from .config import GEMINI_API_KEY, GEMINI_MODELS, SITE_URL
from .models import Booking, Enquiry, User
from .routers import bookings
from .schemas import BookingIn, QuoteIn
from .site import site

log = logging.getLogger("uvicorn.error")
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MAX_ROUNDS = 8
CALL_SECONDS = 15   # one Gemini call
TOTAL_SECONDS = 45  # one customer message
REPEAT_WINDOW = timedelta(minutes=10)  # the same booking or complaint twice in this time is a double click


class AgentError(Exception):
    """Safe to show to the customer."""


# ---------- tools ----------
def track_shipment(db: Session, user: User | None, awb: str):
    return bookings.track(awb, db).model_dump(mode="json")


def get_quote(db: Session, user: User | None, **a):
    _check_route(a)
    result = bookings.rate_quote(QuoteIn(**a), None, db) if user is None else _quote_as(db, user, a)
    return result.model_dump(mode="json")


def _quote_as(db: Session, user: User, a: dict):
    from .security import create_access_token
    return bookings.rate_quote(QuoteIn(**a), create_access_token(user.id), db)  # with the vendor discount


def my_bookings(db: Session, user: User | None):
    if user is None:
        return "The customer is not signed in. Ask them to sign in on the website first."
    return [{"awb": b.awb, "status": b.status, "carrier": b.carrier, "to": b.destination_country or b.delivery_pincode,
             "weight_kg": b.weight_kg, "estimated_price": b.estimated_price, "booked_on": b.created_at.date().isoformat()}
            for b in bookings.my_bookings(user, db)[:10]]


def book_shipment(db: Session, user: User | None, **a):
    if user is None:
        return "Not booked. The customer must sign in on the website first."
    _check_route(a)
    if empty := [k for k in ("carrier", "phone", "pickup_address", "receiver_name", "receiver_address") if not str(a.get(k) or "").strip()]:
        raise HTTPException(422, f"Missing details: {', '.join(empty)}.")
    body = BookingIn(**a)
    carriers = [q.carrier for q in get_quote_rows(db, user, a)]
    if body.carrier not in carriers:
        raise HTTPException(422, f"Carrier must be one of: {', '.join(carriers)}.")
    last = db.scalar(select(Booking).where(Booking.user_id == user.id).order_by(Booking.id.desc()).limit(1))
    if last and _recent(last.created_at) and all(getattr(last, k) == v for k, v in body.model_dump().items()):
        booking = last
    else:
        booking = bookings.create_booking(body, user, db)
    return {"awb": booking.awb, "status": booking.status, "carrier": booking.carrier, "estimated_price": booking.estimated_price,
            "note": "Estimate. The final price is confirmed after re-weighing at pickup."}


def get_quote_rows(db: Session, user: User, a: dict):
    from . import pricing
    from .schemas import CarrierQuote
    fields = {k: v for k, v in a.items() if k in QuoteIn.model_fields}
    return [CarrierQuote(**q) for q in pricing.quote(db, QuoteIn(**fields), user)["quotes"]]


def send_enquiry(db: Session, user: User | None, name: str, phone: str, subject: str, message: str):
    if not (name.strip() and phone.strip() and message.strip()):
        raise HTTPException(422, "Name, phone and message are needed.")
    row = Enquiry(name=name.strip()[:120], email=user.email if user else "", phone=phone.strip()[:20],
                  subject=f"Chat: {subject.strip()}"[:160], message=message.strip()[:2000])
    last = db.scalar(select(Enquiry).where(Enquiry.phone == row.phone, Enquiry.message == row.message).order_by(Enquiry.id.desc()).limit(1))
    if last is None or not _recent(last.created_at):
        db.add(row)
        db.commit()
        last = row
    return {"enquiry_id": last.id, "note": "Saved. The team will contact the customer."}


def website_info(db: Session, user: User | None, topic: str, query: str = ""):
    return knowledge.website_info(db, topic, query)


def _recent(at: datetime) -> bool:
    at = at if at.tzinfo else at.replace(tzinfo=timezone.utc)  # SQLite drops the time zone
    return datetime.now(timezone.utc) - at < REPEAT_WINDOW


def _check_route(a: dict):
    if a.get("shipment_type") == "domestic":
        if not all(str(a.get(k) or "").isdigit() and len(a[k]) == 6 for k in ("pickup_pincode", "delivery_pincode")):
            raise HTTPException(422, "Inside India, both pincodes are needed (6 digits each).")
    elif not str(a.get("destination_country") or "").strip():
        raise HTTPException(422, "The destination country is needed.")


FUNCTIONS = {f.__name__: f for f in (track_shipment, get_quote, website_info, my_bookings, book_shipment, send_enquiry)}
NEEDS_YES = {"book_shipment", "send_enquiry"}  # these save something, so the customer confirms first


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
    _tool("book_shipment", "Book a shipment for the signed-in customer. Get a quote first and let them choose the carrier.",
          ["shipment_type", "weight_kg", "carrier", "phone", "pickup_address", "receiver_name", "receiver_address"],
          **_ROUTE, carrier=("string", "Exact carrier name from get_quote"), category=("string", "What is in the parcel"),
          phone=("string", "Customer's phone"), pickup_address=("string", "Full pickup address"),
          receiver_name=("string", "Receiver's name"), receiver_address=("string", "Receiver's full address")),
    _tool("send_enquiry", "Send a complaint or question to the team, when the other tools cannot solve it.", ["name", "phone", "subject", "message"],
          name=("string", "Customer's name"), phone=("string", "Customer's phone"), subject=("string", "Short subject"), message=("string", "The full problem")),
]


def _instructions(db: Session, user: User | None) -> str:
    s = site(db)
    return f"""You are the AI customer support agent of {s['name']}, a courier company in Bengaluru, India.
Always reply in simple English, short and polite. Use plain text without markdown.
Contact: phone {s['phone']}, email {s['email']}. Address: {s['shop_address']}.
The customer is {'signed in' if user else 'not signed in. They can track and get prices, but must sign in to book or see their bookings'}.
Use the tools for every price, status, delivery time and fact about the company. Never guess them. Always say that prices are estimates.
Answer general questions from website_info. When what you used has a link, end with that exact link. Never write a link that no tool gave you, except these:
prices {SITE_URL}/shipping_rate (abroad) and {SITE_URL}/domestic-quote (inside India), tracking {SITE_URL}/track, sign in {SITE_URL}/signin.
Ask for missing details. Never make up a name, phone number, address or AWB number.
You cannot cancel, refund or change a booking. Offer to send an enquiry for that.
If the website does not answer the question, say so and give the contact details.
Only help with questions about this company's courier and shop services. If a tool says the customer declined, do not repeat it unless they ask."""


# ---------- Gemini ----------
def _call(method: str, url: str, seconds: float, body: dict | None = None) -> dict:
    res = httpx.request(method, url, json=body, timeout=seconds, headers={"x-goog-api-key": GEMINI_API_KEY})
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
            return _call("POST", GEMINI_URL, seconds, {"model": model, **body})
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


def _run(db: Session, user: User | None, call: dict, yes: bool) -> tuple[object, bool]:
    try:
        if call["name"] in NEEDS_YES and not yes:
            return "The customer declined.", False
        return FUNCTIONS[call["name"]](db, user, **(call.get("arguments") or {})), False
    except HTTPException as e:
        return str(e.detail), True
    except (ValidationError, TypeError, KeyError):
        db.rollback()
        return "Some details are missing or wrong.", True


def _results(db: Session, user: User | None, calls: list[dict], yes: bool) -> list[dict]:
    out = []
    for c in calls:
        value, bad = _run(db, user, c, yes)
        out.append({"type": "function_result", "call_id": c["id"], "name": c["name"], "is_error": bad,
                    "result": [{"type": "text", "text": json.dumps(value, ensure_ascii=False)}]})
    return out


def _loop(db: Session, user: User | None, next_input, chat_id: str | None) -> dict:
    deadline = time.monotonic() + TOTAL_SECONDS
    instructions = _instructions(db, user)
    for _ in range(MAX_ROUNDS):
        db.commit()  # give the database connection back while waiting for Gemini
        reply = _ask(deadline, input=next_input, tools=TOOLS, system_instruction=instructions,
                     **({"previous_interaction_id": chat_id} if chat_id else {}))
        chat_id, calls = reply["id"], _calls(reply)
        if not calls:
            return {"chat_id": chat_id, "text": _text(reply) or "Sorry, I could not answer that. Please ask again."}
        pending = [c for c in calls if c["name"] in NEEDS_YES]
        if pending:
            return {"chat_id": chat_id, "pending": [{"name": c["name"], "details": c.get("arguments") or {}} for c in pending]}
        next_input = _results(db, user, calls, False)
    return {"chat_id": None, "text": "Sorry, I could not complete that. Please start again."}


def message(db: Session, user: User | None, text: str, chat_id: str | None) -> dict:
    return _loop(db, user, text, chat_id)


def decide(db: Session, user: User | None, chat_id: str, yes: bool) -> dict:
    """The customer pressed Confirm or Cancel. The details come from the saved chat, not from the browser."""
    db.commit()
    try:
        calls = _calls(_call("GET", f"{GEMINI_URL}/{chat_id}", CALL_SECONDS))
    except httpx.HTTPError as e:
        log.warning("Could not read the chat: %s", type(e).__name__)
        raise AgentError("This could not be confirmed, and nothing was saved. Please try again.")
    if not calls:
        raise AgentError("There is nothing to confirm.")
    results = _results(db, user, calls, yes)
    try:
        return _loop(db, user, results, chat_id)
    except AgentError:  # already saved: never answer as if it was not
        return {"chat_id": None, "text": _plain(results, yes)}


def _plain(results: list[dict], yes: bool) -> str:
    if not yes:
        return "Cancelled. Nothing was saved."
    lines = []
    for r in results:
        value = json.loads(r["result"][0]["text"])
        if r["is_error"] or not isinstance(value, dict):
            lines.append(f"Not saved. {value}")
        elif "awb" in value:
            lines.append(f"Booked. Your AWB number is {value['awb']}. The estimate is ₹{value['estimated_price']}.")
        elif "enquiry_id" in value:
            lines.append("Your message has been sent to our team.")
    return " ".join(lines) or "Done."
