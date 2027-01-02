"""The bill of a courier booking: rate, coupon, GST, total, and money from the wallet."""
import json

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import pricing
from .coupons import coupon_discount
from .models import Booking, Coupon, Payment, Setting, User, WalletTransaction

DEFAULTS = {"gst": 18, "cod": True, "wallet": True}


def settings(db: Session) -> dict:
    row = db.get(Setting, "booking")
    return {**DEFAULTS, **(json.loads(row.value) if row else {})}


def balance(db: Session, user: User) -> int:
    return int(db.scalar(select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(WalletTransaction.user_id == user.id)))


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
    s, total, money = settings(db), subtotal + gst, balance(db, user)
    methods = ["cod"] if s["cod"] else []
    if s["wallet"] and money > 0:
        methods += ["wallet"] if money >= total else ["wallet_cod"] if s["cod"] else []
    return {"carrier": chosen["carrier"], "transit": chosen["transit"], "chargeable_weight_kg": quote["chargeable_weight_kg"], "quoted": chosen["price"],
            "discount": off, "coupon": code if off else "", "coupon_error": coupon_error, "subtotal": subtotal, "gst_percent": percent,
            "gst_included": bool(quote.get("gst_included")), "gst": gst, "total": total, "wallet": money, "wallet_on": s["wallet"], "methods": methods, "_coupon": coupon if off else None}


def pay_from_wallet(db: Session, b: Booking):
    """Takes the whole amount (wallet) or what the wallet has (wallet_cod). The user's row must be locked."""
    amount = min(balance(db, b.user), b.estimated_price)
    if amount <= 0 or (b.payment_method == "wallet" and amount < b.estimated_price):
        raise HTTPException(409, "The wallet does not have enough money. Choose another way to pay.")
    db.add(WalletTransaction(user_id=b.user_id, amount=-amount, note=f"Booking {b.awb}"))
    db.add(Payment(awb=b.awb, amount=amount, method="wallet"))
    b.wallet_paid = amount
    if amount == b.estimated_price:
        b.payment_method, b.payment_status = "wallet", "paid"


def return_wallet_money(db: Session, b: Booking):
    """For a cancelled or refunded booking. Safe to call twice."""
    if not b.wallet_paid:
        return
    db.add(WalletTransaction(user_id=b.user_id, amount=b.wallet_paid, note=f"Refund for booking {b.awb}"))
    db.add(Payment(awb=b.awb, type="refund", amount=b.wallet_paid, method="wallet", status="refunded"))
    b.wallet_paid = 0
    if b.payment_method == "wallet":
        b.payment_status = "refunded"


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
