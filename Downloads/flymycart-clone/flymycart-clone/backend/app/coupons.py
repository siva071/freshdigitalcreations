"""Discount codes, in one place: Admin > Coupons and Admin > Offers (the codes on the Offers page)."""
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .models import Coupon, Offer

INDIA = timezone(timedelta(hours=5, minutes=30))


def today() -> str:
    return datetime.now(INDIA).date().isoformat()


def find(db: Session, code: str, lock: bool = False) -> Coupon | Offer | None:
    """The coupon or offer with this code. One that is on wins over one that is off."""
    code, off = code.strip().upper(), None
    for model in (Coupon, Offer) if code else ():
        query = select(model).where(func.upper(func.trim(model.code)) == code)
        row = db.scalar(query.with_for_update() if lock else query)
        if row and row.is_active:
            return row
        off = off or row
    return off


def count_use(c: Coupon | Offer | None, n: int):
    """Only coupons have a usage limit"""
    if isinstance(c, Coupon):
        c.used_count = max(0, c.used_count + n)


def discount_of(db: Session, code: str, amount: int, lock: bool = False) -> tuple[int, str, Coupon | Offer | None]:
    """(rupees off, reason it cannot be used, the row)"""
    c = find(db, code, lock)
    return (*coupon_discount(c, amount), c) if c else (0, "This coupon code is not correct.", None)


def coupon_discount(c: Coupon | Offer, amount: int) -> tuple[int, str]:
    """Return (discount in rupees, reason it cannot be used)."""
    if not c.is_active:
        return 0, "This code is not active."
    if c.valid_from and today() < c.valid_from:
        return 0, f"This code starts on {c.valid_from}."
    if c.valid_to and today() > c.valid_to:
        return 0, f"This code expired on {c.valid_to}."
    if isinstance(c, Offer):
        off = round(amount * c.discount_percent / 100)
        return off, "" if off else "This offer has no discount."
    if c.usage_limit and c.used_count >= c.usage_limit:
        return 0, "This coupon has reached its usage limit."
    if amount < c.min_order:
        return 0, f"This coupon needs an order of ₹{c.min_order} or more."
    off = c.discount_value if c.discount_type == "fixed" else round(amount * c.discount_value / 100)
    if c.max_discount:
        off = min(off, c.max_discount)
    return min(off, amount), ""
