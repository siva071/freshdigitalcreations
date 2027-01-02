"""What the AI agent may save, and its limits. Everything here waits for the customer's Confirm.

- Only the signed-in customer's own bookings, and only before pickup.
- No refunds, prices, payments or statuses: the team does those in the admin panel.

Each action runs twice: first with save=False, which only checks it, then with save=True after the Confirm.
The dict it returns with save=False is what the customer sees on the Confirm card.
"""
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import booking_money, pricing
from .models import Booking, Enquiry, TrackingEvent, User
from .routers import bookings
from .schemas import BookingIn, QuoteIn
from .site import site

BEFORE_PICKUP = ("booked", "pickup_scheduled")
REPEAT_WINDOW = timedelta(minutes=10)  # the same booking or message again in this time is a double click
CAN_CHANGE = {"phone": 20, "pickup_address": 1000, "receiver_name": 120, "receiver_address": 1000}  # field: longest text


def _need_user(user: User | None) -> User:
    if user is None:
        raise HTTPException(401, "The customer must sign in on the website first.")
    return user


def _recent(at: datetime) -> bool:
    at = at if at.tzinfo else at.replace(tzinfo=timezone.utc)  # SQLite drops the time zone
    return datetime.now(timezone.utc) - at < REPEAT_WINDOW


def _texts(given: dict) -> dict:
    """Trimmed texts for the fields that were filled in."""
    out = {k: str(given[k]).strip() for k in CAN_CHANGE if str(given.get(k) or "").strip()}
    if too_long := [k for k, v in out.items() if len(v) > CAN_CHANGE[k]]:
        raise HTTPException(422, f"Too long: {', '.join(too_long)}.")
    if "phone" in out and not 10 <= sum(ch.isdigit() for ch in out["phone"]) <= 15:
        raise HTTPException(422, "The phone number needs 10 to 15 digits.")
    return out


def check_route(a: dict):
    if a.get("shipment_type") == "domestic":
        if not all(str(a.get(k) or "").isdigit() and len(str(a[k])) == 6 for k in ("pickup_pincode", "delivery_pincode")):
            raise HTTPException(422, "Inside India, both pincodes are needed (6 digits each).")
    elif not str(a.get("destination_country") or "").strip():
        raise HTTPException(422, "The destination country is needed.")


def book_shipment(db: Session, user: User | None, save: bool, **a):
    user = _need_user(user)
    a["shipment_type"] = "domestic" if a.get("shipment_type") == "domestic" else "international"
    check_route(a)
    texts = _texts(a)
    if missing := [k for k in CAN_CHANGE if k not in texts]:
        raise HTTPException(422, f"Missing details: {', '.join(missing)}.")
    try:
        body = BookingIn(**{**a, **texts})
        quotes = pricing.quote(db, QuoteIn(**{k: v for k, v in body.model_dump().items() if k in QuoteIn.model_fields}), user)["quotes"]
    except ValidationError:
        raise HTTPException(422, "The weight or size is not correct.")
    if len(body.category) > 80 or len(body.destination_country) > 80:
        raise HTTPException(422, "The category or country is too long.")
    chosen = next((q for q in quotes if q["carrier"] == body.carrier), None)
    if chosen is None:
        raise HTTPException(422, f"Carrier must be one of: {', '.join(q['carrier'] for q in quotes) or 'none for this route'}.")
    if not save:
        place = f"{body.pickup_pincode} to {body.delivery_pincode}" if body.shipment_type == "domestic" else body.destination_country
        return {"to": place, "weight": f"{body.weight_kg:g} kg", "carrier": body.carrier, "estimated_price": f"₹{chosen['price']:,}", **texts}
    last = db.scalar(select(Booking).where(Booking.user_id == user.id).order_by(Booking.id.desc()).limit(1))
    same = last and _recent(last.created_at) and last.status in BEFORE_PICKUP and all(getattr(last, k) == v for k, v in body.model_dump().items())
    b = last if same else bookings.create_booking(body, user, db)
    return {"done": f"Booked. The AWB number is {b.awb}. The estimate is ₹{b.estimated_price:,}. The final price is confirmed after re-weighing at pickup.", "awb": b.awb}


def _own(db: Session, user: User | None, awb: str) -> Booking:
    user = _need_user(user)
    b = db.scalar(select(Booking).where(Booking.awb == awb.strip().upper(), Booking.user_id == user.id).with_for_update())
    if b is None:
        raise HTTPException(404, "This AWB number is not in the customer's own bookings.")
    return b


def _before_pickup(db: Session, b: Booking):
    if b.status not in BEFORE_PICKUP:
        raise HTTPException(409, f"The status is {b.status.replace('_', ' ')}, so this cannot be changed in the chat. The customer can call {site(db)['phone']}.")


def cancel_booking(db: Session, user: User | None, save: bool, awb: str):
    b = _own(db, user, awb)
    if b.status == "cancelled":
        if save:  # a double click
            return {"done": f"Booking {b.awb} is cancelled.", "awb": b.awb}
        raise HTTPException(409, "This booking is already cancelled.")
    _before_pickup(db, b)
    if b.payment_status == "paid":
        raise HTTPException(409, f"This booking is paid, so the team must cancel it and handle the money. The customer can call {site(db)['phone']}.")
    if not save:
        return {"awb": b.awb, "to": b.destination_country or b.delivery_pincode, "carrier": b.carrier, "estimated_price": f"₹{b.estimated_price:,}"}
    b.status = "cancelled"
    booking_money.return_wallet_money(db, b)
    b.events.append(TrackingEvent(status="cancelled", description="Cancelled by the customer in the chat"))
    db.commit()
    return {"done": f"Booking {b.awb} is cancelled.", "awb": b.awb}


def change_booking(db: Session, user: User | None, save: bool, awb: str, **given):
    b = _own(db, user, awb)
    _before_pickup(db, b)
    if unknown := set(given) - set(CAN_CHANGE):
        raise HTTPException(422, f"These cannot be changed in the chat: {', '.join(sorted(unknown))}.")
    texts = _texts(given)
    new = {k: v for k, v in texts.items() if v != getattr(b, k)}
    if not save:
        if not new:
            raise HTTPException(422, f"Nothing new to change. These can change: {', '.join(CAN_CHANGE)}.")
        return {"awb": b.awb, **{f"new_{k}": v for k, v in new.items()}}
    if new:
        for k, v in new.items():
            setattr(b, k, v)
        # Tracking is public, so the event says what changed but not the new details
        b.events.append(TrackingEvent(status=b.status, description=f"Customer updated: {', '.join(k.replace('_', ' ') for k in new)}"))
        db.commit()
    return {"done": f"Booking {b.awb} is updated.", "awb": b.awb}


def send_complaint(db: Session, user: User | None, save: bool, name: str, phone: str, subject: str, message: str):
    phone = _texts({"phone": phone}).get("phone", "")
    if not (name.strip() and phone and message.strip()):
        raise HTTPException(422, "Name, phone and message are needed.")
    row = Enquiry(name=name.strip()[:120], email=user.email if user else "", phone=phone,
                  subject=f"Chat: {subject.strip()}"[:160], message=message.strip()[:2000])
    if not save:
        return {"name": row.name, "phone": row.phone, "subject": subject.strip()[:150], "message": row.message}
    last = db.scalar(select(Enquiry).where(Enquiry.phone == row.phone, Enquiry.message == row.message).order_by(Enquiry.id.desc()).limit(1))
    if last is None or not _recent(last.created_at):
        db.add(row)
        db.commit()
    return {"done": "The message was sent to the team. They will contact the customer."}


ACTIONS = {f.__name__: f for f in (book_shipment, cancel_booking, change_booking, send_complaint)}
