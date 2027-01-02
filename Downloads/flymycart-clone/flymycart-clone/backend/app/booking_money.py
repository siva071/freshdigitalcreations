"""The bill of a courier booking: rate, coupon, GST, total, and money from the wallet."""
import json

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import pricing, wallet
from .coupons import coupon_discount
from .models import Booking, Coupon, Setting, User

DEFAULTS = {"gst": 18, "cod": True, "wallet": True}


def settings(db: Session) -> dict:
    row = db.get(Setting, "booking")
    return {**DEFAULTS, **(json.loads(row.value) if row else {})}


def gst_percent(db: Session, quote: dict) -> float:
    """0 when the price list already contains the tax (Admin > Domestic Rates)"""
    return 0 if quote.get("gst_included") else settings(db)["gst"]


def bill(db: Session, body, user: User, lock: bool = False) -> dict:
    quote = pricing.quote(db, body, user)
    chosen = next((q for q in quote["quotes"] if q["carrier"] == body.carrier), None)
    if chosen is None:
        raise HTTPException(409, "This courier is not available for the parcel now. Get a new quote.")
    off, coupon_error, coupon = 0, "", None
    if code := body.coupon.strip().upper():
        query = select(Coupon).where(func.upper(Coupon.code) == code)
        coupon = db.scalar(query.with_for_update() if lock else query)
        off, coupon_error = coupon_discount(coupon, chosen["price"]) if coupon else (0, "This coupon code is not correct.")
    percent, subtotal = gst_percent(db, quote), chosen["price"] - off
    gst = round(subtotal * percent / 100)
    s, total, money = settings(db), subtotal + gst, wallet.balance(db, user.id)
    methods = ["cod"] if s["cod"] else []
    if s["wallet"] and money > 0:
        methods += ["wallet"] if money >= total else ["wallet_cod"] if s["cod"] else []
    return {"carrier": chosen["carrier"], "transit": chosen["transit"], "chargeable_weight_kg": quote["chargeable_weight_kg"], "quoted": chosen["price"],
            "discount": off, "coupon": code if off else "", "coupon_error": coupon_error, "subtotal": subtotal, "gst_percent": percent,
            "gst_included": bool(quote.get("gst_included")), "gst": gst, "total": total, "wallet": money, "wallet_on": s["wallet"], "methods": methods, "_coupon": coupon if off else None}


def _wallet_state(b: Booking):
    """Payment fields after the amount from the wallet or the price changed"""
    if b.wallet_paid and b.wallet_paid >= b.estimated_price:
        b.payment_method, b.payment_status = "wallet", "paid"
    elif b.payment_method in ("cod", "wallet", "wallet_cod"):
        b.payment_method, b.payment_status = "wallet_cod" if b.wallet_paid else "cod", "unpaid"


def pay_from_wallet(db: Session, b: Booking, whole: bool = False):
    """Pays what is still open, as far as the wallet goes. The wallet must be locked."""
    due = b.estimated_price - b.wallet_paid
    amount = min(wallet.balance(db, b.user_id), due)
    if amount <= 0 or (whole and amount < due):
        raise HTTPException(409, "The wallet does not have enough money. Choose another way to pay.")
    wallet.take(db, b.user_id, amount, b.awb, f"Booking {b.awb}")
    b.wallet_paid += amount
    _wallet_state(b)


def return_wallet_money(db: Session, b: Booking):
    """For a cancelled or refunded booking. Safe to call twice."""
    if not b.wallet_paid:
        return
    wallet.give_back(db, b.user_id, b.wallet_paid, b.awb, f"Refund for booking {b.awb}")
    b.wallet_paid = 0
    if b.payment_method == "wallet":
        b.payment_status = "refunded"


def price_changed(db: Session, b: Booking, before: int):
    """Money the customer paid too much goes back to the wallet at once. Money that is missing stays open."""
    b.price_was = before
    if (extra := b.wallet_paid - b.estimated_price) > 0:
        wallet.give_back(db, b.user_id, extra, b.awb, f"Lower price for booking {b.awb}")
        b.wallet_paid = b.estimated_price
    _wallet_state(b)


def reprice(b: Booking):
    """After the discount of a booking changed"""
    subtotal = b.quoted_rate - b.discount
    b.gst = round(subtotal * b.gst_percent / 100)
    b.estimated_price = subtotal + b.gst


def set_total(b: Booking, total: int):
    """The admin typed a new total: split it into rate and GST again"""
    b.estimated_price = total
    if b.quoted_rate:
        subtotal = round(total / (1 + b.gst_percent / 100))
        b.gst, b.quoted_rate = total - subtotal, subtotal + b.discount
