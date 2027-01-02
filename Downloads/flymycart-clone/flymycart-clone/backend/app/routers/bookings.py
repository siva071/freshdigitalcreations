"""Rate quotes, bookings and public tracking."""
import json
import logging
import random
import time
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Body, Depends, HTTPException, Path, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .. import booking_money, coupons, documents, pricing, wallet
from ..database import get_db
from ..deps import get_current_user, oauth2_scheme
from ..models import Booking, QuoteRequest, TrackingEvent, User, WalletTransaction
from ..security import decode_access_token
from ..schemas import BookingFormIn, BookingIn, BookingOut, BookingSummaryIn, QuoteIn, QuoteOut, TrackOut

router = APIRouter(prefix="/api", tags=["shipping"])

ESTIMATE_NOTE = ("Estimate only — live DHL/FedEx/UPS/Aramex rate APIs are not connected yet. "
                 "Final price is confirmed after re-weighing at pickup.")


@router.post("/rates/quote", response_model=QuoteOut)
def rate_quote(body: QuoteIn, token: str | None = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    if body.shipment_type == "international" and not body.destination_country:
        raise HTTPException(422, "destination_country is required for international quotes.")
    user_id = decode_access_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    user = user if user and user.is_active else None
    result = pricing.quote(db, body, user)
    _save_quote(db, body, user, result["quotes"])
    return QuoteOut(note=ESTIMATE_NOTE, shipment_type=body.shipment_type,
                    destination_country=body.destination_country, gst_percent=booking_money.gst_percent(db, result), **result)


@router.get("/pincode/{pin}")
def pincode_place(pin: str = Path(pattern=r"^[1-9]\d{5}$"), db: Session = Depends(get_db)):
    """City and state for a pincode from Admin > Domestic Pincodes. Empty texts when it is not in the list."""
    return pricing.place_of(db, int(pin))


def _last10(phone: str) -> str:
    return "".join(ch for ch in phone if ch.isdigit())[-10:]


def _place(body) -> str:
    return f"{body.pickup_pincode} to {body.delivery_pincode}" if body.shipment_type == "domestic" else body.destination_country


def _save_quote(db: Session, body: QuoteIn, user: User | None, quotes: list):
    """Keep the price check for the admin panel. Never let this break the quote itself."""
    try:
        db.add(QuoteRequest(
            user_id=user.id if user else None, name=user.name if user else "Guest User",
            phone=_last10(body.phone or (user.phone if user else "")), shipment_type=body.shipment_type[:20],
            destination=_place(body)[:120], category=body.category[:80], weight_kg=body.weight_kg, quotes=json.dumps(quotes)))
        db.commit()
    except Exception:
        db.rollback()
        logging.getLogger("uvicorn.error").exception("Could not save quote request")


def _mark_quote_selected(db: Session, user: User, body: BookingIn):
    who = [QuoteRequest.user_id == user.id]
    phone = _last10(body.phone or user.phone)
    if len(phone) == 10:
        who.append(QuoteRequest.phone == phone)
    row = db.scalar(select(QuoteRequest).where(
        or_(*who), QuoteRequest.destination == _place(body)[:120], QuoteRequest.status != "selected",
        QuoteRequest.created_at > datetime.now(timezone.utc) - timedelta(days=7)).order_by(QuoteRequest.id.desc()).limit(1))
    if row:
        row.status = "selected"


def _make_awb(db: Session) -> str:
    while True:
        awb = f"GBC{int(time.time())}{random.randint(100, 999)}"
        if not db.scalar(select(Booking).where(Booking.awb == awb)):
            return awb


def _first_events() -> list[TrackingEvent]:
    return [
        TrackingEvent(status="booked", description="Shipment booked & AWB generated", location="Bengaluru, India"),
        TrackingEvent(status="pickup_scheduled", description="Free doorstep pickup will be scheduled — our team will call you", location="Bengaluru, India"),
    ]


@router.post("/bookings", response_model=BookingOut, status_code=201)
def create_booking(body: BookingIn, user: User = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    """Booking requires login (guest users can still get a quote first)."""
    result = pricing.quote(db, body, user)
    if not result["quotes"]:
        raise HTTPException(409, "No carrier is available for this route right now. Please contact us.")
    # Price = chosen carrier's estimate if matched, else the cheapest quote
    chosen = next((q for q in result["quotes"] if q["carrier"] == body.carrier), None)
    price = chosen["price"] if chosen else min(q["price"] for q in result["quotes"])
    booking = Booking(
        awb=_make_awb(db), user_id=user.id,
        chargeable_weight_kg=result["chargeable_weight_kg"], estimated_price=price,
        status="booked", **body.model_dump(),
    )
    booking.events = _first_events()
    # Status stays "booked"; pickup_scheduled event is the next step for ops to confirm.
    db.add(booking)
    _mark_quote_selected(db, user, body)
    db.commit()
    db.refresh(booking)
    return booking


@router.post("/bookings/summary")
def booking_summary(body: BookingSummaryIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The bill for the booking page"""
    return {k: v for k, v in booking_money.bill(db, body, user).items() if k[0] != "_"}


@router.post("/bookings/confirm", response_model=BookingOut, status_code=201)
def confirm_booking(body: BookingFormIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """The booking page: full details, GST, coupon and payment"""
    wallet.lock(db, user.id)
    bill = booking_money.bill(db, body, user, lock=True)
    if bill["coupon_error"]:
        raise HTTPException(409, bill["coupon_error"])
    if body.total != bill["total"]:
        raise HTTPException(409, f"The price changed. The new total is ₹{bill['total']:,}. Look at the summary and confirm again.")
    if body.payment_method not in bill["methods"]:
        raise HTTPException(409, "This way to pay is not available now. Choose another one.")
    if body.payment_method != "cod" and body.wallet_used is not None and body.wallet_used != min(bill["wallet"], bill["total"]):
        raise HTTPException(409, "Your wallet balance changed. Look at the summary and confirm again.")
    data = body.model_dump(exclude={"total", "coupon", "carrier", "wallet_used"})
    b = Booking(awb=_make_awb(db), user=user, carrier=bill["carrier"], chargeable_weight_kg=bill["chargeable_weight_kg"], estimated_price=bill["total"],
                quoted_rate=bill["quoted"], discount=bill["discount"], coupon_code=bill["coupon"], gst_percent=bill["gst_percent"], gst=bill["gst"],
                wallet_paid=0, payment_status="unpaid", status="booked", **data)
    b.events = _first_events()
    db.add(b)
    coupons.count_use(bill["_coupon"], 1)
    db.flush()
    if body.payment_method != "cod":
        booking_money.pay_from_wallet(db, b, whole=body.payment_method == "wallet")
    _mark_quote_selected(db, user, body)
    db.commit()
    db.refresh(b)
    return b


MAX_DOCUMENT = 3_500_000  # Vercel refuses requests over 4.5 MB


@router.put("/bookings/{booking_id}/document")
def save_document(booking_id: int, name: str = Query(default="document", max_length=160), data: bytes = Body(media_type="application/octet-stream"),
                  user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    b = get_booking(booking_id, user, db)
    if b.status not in ("booked", "pickup_scheduled"):
        raise HTTPException(409, "The parcel is already on its way, so the document cannot change.")
    if len(data) > MAX_DOCUMENT:
        raise HTTPException(413, "This file is too large. Use a file under 3.5 MB.")
    if documents.kind(data) is None:
        raise HTTPException(422, "Use a PDF, PNG or JPG file.")
    documents.save(db, b, name, data)
    db.commit()
    return {"name": b.document_name}


@router.post("/bookings/{booking_id}/wallet", response_model=BookingOut)
def pay_open_amount(booking_id: int, amount: int = Body(embed=True, gt=0), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """My account: pay what is still open from the wallet, for example after the team changed the price"""
    wallet.lock(db, user.id)
    b = db.scalar(select(Booking).where(Booking.id == booking_id, Booking.user_id == user.id).with_for_update())
    if b is None:
        raise HTTPException(404, "Booking not found.")
    if b.payment_status != "unpaid" or b.status in ("cancelled", "returned", "delivered") or not booking_money.settings(db)["wallet"]:
        raise HTTPException(409, "This booking cannot be paid from the wallet now.")
    if amount != min(wallet.balance(db, user.id), b.estimated_price - b.wallet_paid):
        raise HTTPException(409, "The price or your wallet balance changed. Look at the new amount and try again.")
    booking_money.pay_from_wallet(db, b)
    db.commit()
    db.refresh(b)
    return b


@router.get("/wallet")
def my_wallet(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(WalletTransaction).where(WalletTransaction.user_id == user.id).order_by(WalletTransaction.id.desc()).limit(50))
    return {"balance": wallet.balance(db, user.id), "on": booking_money.settings(db)["wallet"], "items": [{"id": t.id, "amount": t.amount, "note": t.note, "created_at": t.created_at} for t in rows]}


@router.get("/bookings", response_model=list[BookingOut])
def my_bookings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(Booking).where(Booking.user_id == user.id).order_by(Booking.id.desc())
    ).all()


@router.get("/bookings/{booking_id}", response_model=BookingOut)
def get_booking(booking_id: int, user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    booking = db.get(Booking, booking_id)
    if booking is None or booking.user_id != user.id:
        raise HTTPException(404, "Booking not found.")
    return booking


@router.get("/track/{awb}", response_model=TrackOut)
def track(awb: str, db: Session = Depends(get_db)):
    """Public tracking by AWB. Real bookings only — no demo/fake timeline."""
    booking = db.scalar(select(Booking).where(Booking.awb == awb.strip().upper()))
    if booking is None:
        raise HTTPException(
            404,
            "No shipment found for this AWB number. Check the number, or message us on "
            "WhatsApp +91 99457 86417 if you booked offline.",
        )
    return TrackOut(awb=booking.awb, status=booking.status, carrier=booking.carrier,
                    destination_country=booking.destination_country, events=booking.events)
