"""Rate quotes, bookings and public tracking."""
import random
import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import rates
from ..database import get_db
from ..deps import get_current_user
from ..models import Booking, TrackingEvent, User
from ..schemas import BookingIn, BookingOut, QuoteIn, QuoteOut, TrackOut

router = APIRouter(prefix="/api", tags=["shipping"])

ESTIMATE_NOTE = ("Estimate only — live DHL/FedEx/UPS/Aramex rate APIs are not connected yet. "
                 "Final price is confirmed after re-weighing at pickup.")


@router.post("/rates/quote", response_model=QuoteOut)
def rate_quote(body: QuoteIn):
    if body.shipment_type == "international" and not body.destination_country:
        raise HTTPException(422, "destination_country is required for international quotes.")
    result = rates.quote(body.shipment_type, body.destination_country, body.weight_kg,
                         body.length_cm, body.width_cm, body.height_cm)
    return QuoteOut(note=ESTIMATE_NOTE, shipment_type=body.shipment_type,
                    destination_country=body.destination_country, **result)


def _make_awb(db: Session) -> str:
    while True:
        awb = f"FMC{int(time.time())}{random.randint(100, 999)}"
        if not db.scalar(select(Booking).where(Booking.awb == awb)):
            return awb


@router.post("/bookings", response_model=BookingOut, status_code=201)
def create_booking(body: BookingIn, user: User = Depends(get_current_user),
                   db: Session = Depends(get_db)):
    """Booking requires login (guest users can still get a quote first)."""
    result = rates.quote(body.shipment_type, body.destination_country, body.weight_kg,
                         body.length_cm, body.width_cm, body.height_cm)
    # Price = chosen carrier's estimate if matched, else the cheapest quote
    chosen = next((q for q in result["quotes"] if q["carrier"] == body.carrier), None)
    price = chosen["price"] if chosen else min(q["price"] for q in result["quotes"])
    booking = Booking(
        awb=_make_awb(db), user_id=user.id,
        chargeable_weight_kg=result["chargeable_weight_kg"], estimated_price=price,
        status="booked", **body.model_dump(),
    )
    booking.events = [
        TrackingEvent(status="booked", description="Shipment booked & AWB generated",
                      location="Bengaluru, India"),
        TrackingEvent(status="pickup_scheduled",
                      description="Free doorstep pickup will be scheduled — our team will call you",
                      location="Bengaluru, India"),
    ]
    # Status stays "booked"; pickup_scheduled event is the next step for ops to confirm.
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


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
