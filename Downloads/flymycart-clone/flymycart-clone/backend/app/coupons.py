"""Coupon rules, in one place."""
from datetime import datetime, timedelta, timezone

from .models import Coupon

INDIA = timezone(timedelta(hours=5, minutes=30))


def today() -> str:
    return datetime.now(INDIA).date().isoformat()


def coupon_discount(c: Coupon, amount: int) -> tuple[int, str]:
    """Return (discount in rupees, reason it cannot be used)."""
    if not c.is_active:
        return 0, "This coupon is not active."
    if c.valid_from and today() < c.valid_from:
        return 0, f"This coupon starts on {c.valid_from}."
    if c.valid_to and today() > c.valid_to:
        return 0, f"This coupon expired on {c.valid_to}."
    if c.usage_limit and c.used_count >= c.usage_limit:
        return 0, "This coupon has reached its usage limit."
    if amount < c.min_order:
        return 0, f"This coupon needs an order of ₹{c.min_order} or more."
    off = c.discount_value if c.discount_type == "fixed" else round(amount * c.discount_value / 100)
    if c.max_discount:
        off = min(off, c.max_discount)
    return min(off, amount), ""
