"""Store checkout: weight, delivery charge, coupon and the final total. The server works out every price."""
import json
import re
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import pricing, wallet
from .coupons import coupon_discount
from .models import Coupon, Product, Setting, ShopzaOrder, User
from .schemas import QuoteIn

DEFAULTS = {"fee": 49, "free_above": 499, "eta": "2 to 5 days", "handling": 0, "min_order": 0, "cod": True, "cod_limit": 5000, "wallet": True,
            "packing_weight": 0.2, "default_weight": 0.5}
# What a customer sees in the order history
STEPS = {"awaiting_payment": "Waiting for payment", "placed": "Order placed", "confirmed": "Confirmed", "packed": "Packed", "shipped": "Shipped", "delivered": "Delivered", "cancelled": "Cancelled"}


def settings(db: Session) -> dict:
    row = db.get(Setting, "store")
    return {**DEFAULTS, **(json.loads(row.value) if row else {})}


def weight_of(p: Product, default: float) -> float:
    """Kilograms of one piece: the saved weight, or the pack size when it is a weight like '500 g' or '2 x 50 g'."""
    if p.weight_kg:
        return p.weight_kg
    m = re.fullmatch(r"(?:(\d+)\s*x\s*)?(\d+(?:\.\d+)?)\s*(kg|g|gm|grams?|l|litre|liter|ml)", (p.unit or "").strip().lower())
    if not m:
        return default
    return int(m[1] or 1) * float(m[2]) * (1 if m[3] in ("kg", "l", "litre", "liter") else 0.001)


def add_event(o: ShopzaOrder, status: str):
    events = json.loads(o.events or "[]")
    if not events or events[-1]["status"] != status:
        o.events = json.dumps([*events, {"status": status, "at": datetime.now(timezone.utc).isoformat()}])


def summary(db: Session, items, country: str, coupon: str = "", option: str = "", user: User | None = None, lock: bool = False) -> dict:
    """The bill. `coupon_error` and `delivery_error` explain what is missing, so the page can show the rest."""
    s = settings(db)
    found = {p.id: p for p in db.scalars(select(Product).where(Product.id.in_([i.product_id for i in items])))}
    lines, weight = [], s["packing_weight"]
    for i in items:
        p = found.get(i.product_id)
        if p is None or not p.is_active:
            raise HTTPException(409, f"{p.name if p else 'A product'} is no longer sold. Remove it from your cart.")
        lines.append((p, i.quantity))
        weight += weight_of(p, s["default_weight"]) * i.quantity
    goods = sum(p.price * n for p, n in lines)
    mrp = sum(max(p.mrp, p.price) * n for p, n in lines)
    code, off, coupon_error = coupon.strip().upper(), 0, ""
    if code:
        query = select(Coupon).where(func.upper(Coupon.code) == code)
        c = db.scalar(query.with_for_update() if lock else query)
        off, coupon_error = coupon_discount(c, goods) if c else (0, "This coupon code is not correct.")
    options, delivery_error = [], ""
    if country.strip().lower() == "india":
        free = s["free_above"] and goods - off >= s["free_above"]
        options = [{"id": "standard", "name": "Standard delivery", "transit": s["eta"], "price": 0 if free else s["fee"]}]
    elif country.strip():
        try:
            quotes = pricing.quote(db, QuoteIn(destination_country=country, weight_kg=round(weight, 3)), user)["quotes"]
            options = sorted(({"id": q["carrier"], "name": q["carrier"], "transit": q["transit"], "price": q["price"]} for q in quotes), key=lambda q: q["price"])
        except HTTPException as e:
            delivery_error = str(e.detail)
        if not options:
            delivery_error = delivery_error or f"We have no courier for {country} right now."
    chosen = next((o for o in options if o["id"] == option), options[0] if options else None)
    total = goods - off + s["handling"] + (chosen["price"] if chosen else 0)
    return {"items": sum(n for _, n in lines), "mrp": mrp, "goods": goods, "discount": off, "coupon": code if off else "", "coupon_error": coupon_error,
            "options": options, "option": chosen["id"] if chosen else "", "shipping": chosen["price"] if chosen else 0, "delivery_error": delivery_error,
            "handling": s["handling"], "total": total, "weight_kg": round(weight, 2),
            "min_order": s["min_order"] if goods < s["min_order"] else 0, "_lines": lines, "_chosen": chosen}


def split(db: Session, user: User | None, total: int, use: bool) -> dict:
    """What the wallet pays and what is left"""
    on = bool(settings(db)["wallet"])
    money = wallet.balance(db, user.id) if user and on else 0
    used = min(money, total) if use else 0
    return {"wallet": money, "wallet_on": on, "wallet_used": used, "to_pay": total - used}


def return_wallet_money(db: Session, o: ShopzaOrder):
    """For a cancelled or refunded order. Safe to call twice. wallet_paid stays, because it is part of the bill."""
    if not o.wallet_paid or o.wallet_returned:
        return
    wallet.give_back(db, o.user_id, o.wallet_paid, f"SHOP-{o.id}", f"Refund for store order #{o.id}")
    o.wallet_returned = True
    if o.payment_method == "wallet":
        o.payment_status = "refunded"


def methods(db: Session, country: str, total: int, online: bool, paid: int = 0) -> list[str]:
    """Ways to pay `total`, the part that the wallet (`paid`) does not cover"""
    if paid and not total:
        return ["wallet"]
    s, out = settings(db), []
    if online:
        out.append("online")
    if country.strip().lower() == "india" and s["cod"] and (not s["cod_limit"] or total <= s["cod_limit"]):
        out.append("cod")
    return out or ["later"]  # the team asks for the payment before it sends the order
