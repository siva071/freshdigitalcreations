"""Works out the prices a customer sees.

Abroad:  Zone Management rates, then the Rates list, then the built-in estimates.
India:   Domestic Rates by pincode area, then the built-in estimates.
A signed-in vendor gets their discount on top.
"""
import json
import math
import re

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from . import rates
from .models import AdminRow, Setting, User, Vendor
from .rows import SHORT_NAMES, area_of, country_key

DOMESTIC_DEFAULTS = {"divisor": 4700, "rounding": "0.5", "min_weight": 0.5, "gst": 18, "fuel": 51}


def domestic_settings(db: Session) -> dict:
    row = db.get(Setting, "domestic")
    return {**DOMESTIC_DEFAULTS, **(json.loads(row.value) if row else {})}


def vendor_discount(db: Session, user: User | None) -> float:
    if user is None:
        return 0
    v = db.scalar(select(Vendor).where(Vendor.user_id == user.id, Vendor.active))
    return v.discount if v else 0


def _volume(b) -> float:
    return b.length_cm * b.width_cm * b.height_cm if b.length_cm and b.width_cm and b.height_cm else 0


def _name(carrier: str, service: str) -> str:
    return f"{carrier} {service}".strip()[:80]


def _abroad(db: Session, b, weight: float) -> list[dict]:
    country = country_key(b.destination_country)
    zone = db.scalar(select(AdminRow).where(AdminRow.kind == "zone", AdminRow.k1 == country).order_by(AdminRow.id).limit(1))
    if zone and not zone.active:
        raise HTTPException(409, f"We do not ship to {b.destination_country} right now. Please contact us.")
    found = {}
    if zone:
        for r in db.scalars(select(AdminRow).where(AdminRow.kind == "zone_rate", AdminRow.active, AdminRow.k1 == zone.k2,
                                                   AdminRow.hi >= weight - 1e-9).order_by(AdminRow.hi)):
            found.setdefault((r.k2, r.k3), r)  # the smallest slab that fits
    if not found:
        for r in db.scalars(select(AdminRow).where(AdminRow.kind == "intl_rate", AdminRow.active, AdminRow.k1 == country,
                                                   AdminRow.lo <= weight, AdminRow.hi >= weight).order_by(AdminRow.hi)):
            found.setdefault((r.k2, r.k3), r)
    return [{"carrier": _name(r.k2, r.k3), "transit": json.loads(r.data).get("transit") or "Ask us", "price": r.amount}
            for r in found.values()]


def _covers(spec: str, pin: int, areas: set[str]) -> bool:
    if m := re.fullmatch(r"(\d{6})(?:-(\d{6}))?", spec):
        return int(m[1]) <= pin <= int(m[2] or m[1])
    return spec in areas


def place_of(db: Session, pin: int) -> dict:
    """City and state of a pincode for the customer's form. The smallest range is the most exact one."""
    rows = db.scalars(select(AdminRow).where(AdminRow.kind == "pincode", AdminRow.active, AdminRow.lo <= pin, AdminRow.hi >= pin)
                      .order_by(AdminRow.hi - AdminRow.lo, AdminRow.id)).all()
    found = [json.loads(r.data) for r in rows]
    # "Delhi - Metro/Tier1": the customer sees only the state, not the price category
    return {"state": found[0]["state"].rsplit(" - ", 1)[0].strip() if found else "", "city": next((d["city"] for d in found if d.get("city")), "")}


def _in_india(db: Session, b) -> tuple[list[dict], float] | None:
    if not (b.pickup_pincode.isdigit() and b.delivery_pincode.isdigit()):
        return None
    rows = db.scalars(select(AdminRow).where(AdminRow.kind == "domestic_rate", AdminRow.active)).all()
    if not rows:
        return None
    s = domestic_settings(db)
    pins = [int(b.pickup_pincode), int(b.delivery_pincode)]
    start, end = ({r.k1 for r in db.scalars(select(AdminRow).where(AdminRow.kind == "pincode", AdminRow.active, AdminRow.lo <= p, AdminRow.hi >= p))} for p in pins)

    def billed(divisor):
        w = max(b.weight_kg, _volume(b) / divisor if divisor else 0, s["min_weight"])
        step = {"0.5": 0.5, "1": 1}.get(s["rounding"])
        return math.ceil(w / step - 1e-9) * step if step else w
    found = {}
    for r in rows:
        d = json.loads(r.data)
        to = area_of(d["to_area"])
        if not _covers(r.k1, pins[0], start) or not _covers(to, pins[1], end):
            continue
        w = billed(d["divisor"] or s["divisor"])
        if not ((r.lo < w or r.lo == 0) and w <= r.hi):
            continue
        fuel, gst = (s[k] if d[k] is None else d[k] for k in ("fuel", "gst"))
        price = d["base_rate"] * (w if d["rate_type"] == "per_kg" else 1) * (1 + fuel / 100) * (1 + gst / 100)
        exact = r.k1[:1].isdigit() + to[:1].isdigit()  # a pincode range beats an area name
        key = (r.k2, r.k3)
        if key not in found or exact > found[key][0]:
            found[key] = (exact, {"carrier": _name(*key), "transit": f"{d['eta_min']}-{d['eta_max']} Days", "price": price, "_c": r.k2})
    return ([v[1] for v in found.values()], billed(s["divisor"])) if found else None


def quote(db: Session, b, user: User | None = None) -> dict:
    """Same shape as rates.quote, plus the vendor discount."""
    country = b.destination_country.strip()
    country = SHORT_NAMES.get(country.lower(), "").title() or country
    result = rates.quote(b.shipment_type, country, b.weight_kg, b.length_cm, b.width_cm, b.height_cm, rates.load_table(db))
    if b.shipment_type == "domestic":
        if own := _in_india(db, b):
            result["quotes"], result["chargeable_weight_kg"] = own[0], round(own[1], 2)
            result["gst_included"] = True  # _in_india adds the tax of each rate
            result["dimensional_weight_kg"] = round(_volume(b) / (domestic_settings(db)["divisor"] or 5000), 2)
        off = {r.k1 for r in db.scalars(select(AdminRow).where(AdminRow.kind == "domestic_carrier", AdminRow.active.is_(False)))}
        result["quotes"] = [q for q in result["quotes"] if (q.get("_c") or q["carrier"]).lower() not in off]
    elif own := _abroad(db, b, result["chargeable_weight_kg"]):
        result["quotes"] = own
    discount = vendor_discount(db, user)
    result["quotes"] = [{"carrier": q["carrier"], "transit": q["transit"], "price": round(q["price"] * (1 - discount / 100))} for q in result["quotes"]]
    return {**result, "vendor_discount_percent": discount}
