"""Admin panel: editable lists (rates, zones, pincodes, website content), vendors, reserved IDs, leads."""
import json
import random
import secrets
from collections import Counter
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, ValidationError, field_validator
from sqlalchemy import delete, func, insert, or_, select, update
from sqlalchemy.orm import Session, joinedload

from .. import pricing, rates, rows, site
from ..database import get_db
from ..models import AdminRow, Booking, Product, QuoteRequest, ReservedTracking, Setting, User, Vendor
from ..schemas import _check_email
from ..security import hash_password
from .admin import _dt, require_admin_token
from .admin_extra import _set

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin_token)])
public = APIRouter(prefix="/api", tags=["site"])
PREFIX = "GBC"  # start of every new tracking ID


def _kind(kind: str) -> str:
    if kind not in rows.KINDS:
        raise HTTPException(404, "Unknown list.")
    return kind


def _columns(kind: str, raw: dict, where: str = "") -> dict:
    try:
        return rows.columns(kind, raw)
    except ValidationError as e:
        first = e.errors()[0]
        raise HTTPException(422, f"{where}{str((first['loc'] or ('record',))[0]).replace('_', ' ')}: {first['msg'].removeprefix('Value error, ')}")
    except ValueError as e:
        raise HTTPException(422, f"{where}{e}")


def _check_unique(db: Session, kind: str, cols: dict, skip: int = 0):
    if kind in ("zone", "domestic_carrier", "shop_category") and db.scalar(select(AdminRow.id).where(
            AdminRow.kind == kind, AdminRow.k1 == cols["k1"], AdminRow.id != skip).limit(1)):
        raise HTTPException(409, "This name is already in the list. Edit that row instead.")


# ---------- lists ----------
@router.get("/rows/{kind}")
def list_rows(kind: str, q: str = "", k1: str = "", k2: str = "", k3: str = "", hi: float | None = None,
              limit: int = 50, offset: int = 0, db: Session = Depends(get_db)):
    where = [AdminRow.kind == _kind(kind)]
    if q.strip():
        like = f"%{q.strip()}%"
        terms = [AdminRow.k1.ilike(like), AdminRow.k2.ilike(like), AdminRow.k3.ilike(like)]
        if kind not in ("zone_rate", "intl_rate"):
            terms.append(AdminRow.data.ilike(like))
        if kind == "zone_rate":  # find a zone by one of its countries
            terms.append(AdminRow.k1.in_(select(AdminRow.k2).where(AdminRow.kind == "zone", or_(AdminRow.k1.ilike(like), AdminRow.data.ilike(like))).scalar_subquery()))
        if kind == "pincode" and q.strip().isdigit() and len(q.strip()) == 6:
            terms.append((AdminRow.lo <= int(q)) & (AdminRow.hi >= int(q)))
        where.append(or_(*terms))
    where += [col == v for col, v in ((AdminRow.k1, k1), (AdminRow.k2, k2), (AdminRow.k3, k3)) if v]
    if hi is not None:
        where.append(AdminRow.hi == hi)
    total, amount, active = db.execute(select(func.count(), func.coalesce(func.sum(AdminRow.amount), 0),
                                              func.count().filter(AdminRow.active)).where(*where)).one()
    # The same numbers without search and filters, so the page needs only one request
    every, every_on = (total, active) if len(where) == 1 else db.execute(
        select(func.count(), func.count().filter(AdminRow.active)).where(AdminRow.kind == kind)).one()
    order = {"zone_rate": (AdminRow.k1, AdminRow.k2, AdminRow.k3, AdminRow.hi), "intl_rate": (AdminRow.k1, AdminRow.k2, AdminRow.hi),
             "zone": (AdminRow.k1,), "pincode": (AdminRow.lo,)}.get(kind, (AdminRow.position, AdminRow.id))
    items = db.scalars(select(AdminRow).where(*where).order_by(*order).limit(min(max(limit, 1), 20000)).offset(max(offset, 0)))
    return {"total": total, "active": active, "amount": amount, "all": {"total": every, "active": every_on}, "items": [rows.out(r) for r in items]}


@router.get("/rows/{kind}/options")
def options(kind: str, db: Session = Depends(get_db)):
    """Values for the filter menus."""
    return {k: sorted(v for v in db.scalars(select(col).where(AdminRow.kind == _kind(kind)).distinct()) if v)
            for k, col in (("k1", AdminRow.k1), ("k2", AdminRow.k2), ("k3", AdminRow.k3))}


@router.post("/rows/{kind}", status_code=201)
def create_row(kind: str, body: dict, db: Session = Depends(get_db)):
    cols = _columns(_kind(kind), body)
    _check_unique(db, kind, cols)
    last = db.scalar(select(func.max(AdminRow.position)).where(AdminRow.kind == kind)) or 0
    r = AdminRow(**cols, position=last + 1)
    db.add(r); db.commit(); db.refresh(r)
    return rows.out(r)


def _row(db: Session, kind: str, row_id: int) -> AdminRow:
    r = db.get(AdminRow, row_id)
    if r is None or r.kind != kind:
        raise HTTPException(404, "This row no longer exists.")
    return r


@router.put("/rows/{kind}/{row_id}")
def update_row(kind: str, row_id: int, body: dict, db: Session = Depends(get_db)):
    r = _row(db, _kind(kind), row_id)
    cols = _columns(kind, body)
    _check_unique(db, kind, cols, row_id)
    if kind == "shop_category":  # products follow when a category gets a new name
        old, new = json.loads(r.data)["name"], json.loads(cols["data"])["name"]
        db.execute(update(Product).where(Product.category == old).values(category=new))
    for k, v in cols.items():
        setattr(r, k, v)
    db.commit(); db.refresh(r)
    return rows.out(r)


class MoveIn(BaseModel):
    up: bool


@router.post("/rows/{kind}/{row_id}/move")
def move_row(kind: str, row_id: int, body: MoveIn, db: Session = Depends(get_db)):
    _row(db, _kind(kind), row_id)
    items = db.scalars(select(AdminRow).where(AdminRow.kind == kind).order_by(AdminRow.position, AdminRow.id)).all()
    at = next(i for i, r in enumerate(items) if r.id == row_id)
    # Menu links move inside their own menu
    near = [i for i, r in enumerate(items) if (i < at if body.up else i > at) and (kind != "menu" or r.k1 == items[at].k1)]
    if near:
        to = near[-1] if body.up else near[0]
        items[at], items[to] = items[to], items[at]
    for i, r in enumerate(items):
        r.position = i + 1
    db.commit()
    return {"message": "Moved."}


class PickIn(BaseModel):
    ids: list[int] = Field(default=[], max_length=20000)
    all: bool = False


def _picked(kind: str, body: PickIn):
    if not body.all and not body.ids:
        raise HTTPException(422, "Choose at least one row.")
    return [AdminRow.kind == _kind(kind)] + ([] if body.all else [AdminRow.id.in_(body.ids)])


@router.post("/rows/{kind}/delete")
def delete_rows(kind: str, body: PickIn, db: Session = Depends(get_db)):
    n = db.execute(delete(AdminRow).where(*_picked(kind, body))).rowcount
    db.commit()
    return {"deleted": n}


class AdjustIn(PickIn):
    percent: float = Field(ge=-90, le=500)


@router.post("/rows/{kind}/adjust")
def adjust_rows(kind: str, body: AdjustIn, db: Session = Depends(get_db)):
    price = rows.KINDS[_kind(kind)][2]
    if not price or not body.percent:
        raise HTTPException(422, "Enter a percentage, such as 5 or -3.")
    picked = db.scalars(select(AdminRow).where(*_picked(kind, body))).all()
    digits = 2 if kind == "domestic_rate" else 0
    for r in picked:
        d = json.loads(r.data)
        d[price] = max(round(d[price] * (1 + body.percent / 100), digits), 0.01 if digits else 1)
        r.amount, r.data = d[price], json.dumps(d)
    db.commit()
    return {"changed": len(picked)}


class ImportIn(BaseModel):
    rows: list[dict] = Field(min_length=1, max_length=20000)
    replace: bool = False


@router.post("/rows/{kind}/import", status_code=201)
def import_rows(kind: str, body: ImportIn, db: Session = Depends(get_db)):
    """All or nothing: one bad line stops the upload and nothing changes."""
    new = [_columns(_kind(kind), raw, f"Row {i + 1}, ") for i, raw in enumerate(body.rows)]
    if kind in ("zone", "domestic_carrier"):
        names = Counter(c["k1"] for c in new)
        if twice := next((n for n, times in names.items() if times > 1), None):
            raise HTTPException(422, f"{twice.title()} is in the file more than once.")
        if not body.replace:
            db.execute(delete(AdminRow).where(AdminRow.kind == kind, AdminRow.k1.in_(list(names))))  # newer line wins
    if body.replace:
        db.execute(delete(AdminRow).where(AdminRow.kind == kind))
    last = db.scalar(select(func.max(AdminRow.position)).where(AdminRow.kind == kind)) or 0
    db.execute(insert(AdminRow), [{**c, "position": last + i + 1} for i, c in enumerate(new)])
    db.commit()
    return {"added": len(new)}


@router.post("/zones/starter", status_code=201)
def starter_zones(db: Session = Depends(get_db)):
    """Turn the website's current built-in prices into zones and zone rates that can be edited."""
    if db.scalar(select(AdminRow.id).where(AdminRow.kind.in_(("zone", "zone_rate"))).limit(1)):
        raise HTTPException(409, "You already have zones or zone rates.")
    table = rates.load_table(db)
    per_kg = sorted(set(table["countries"].values()))
    code = {p: chr(65 + i) if i < 26 else f"Z{i}" for i, p in enumerate(per_kg)}
    zones = [{"country": c, "zone": code[p], "order": i + 1} for i, (c, p) in enumerate(sorted(table["countries"].items()))]
    slabs = [i / 2 for i in range(1, 61)] + list(range(31, 71))
    prices = [{"zone": code[p], "carrier": c["name"].split(" ")[0], "service": " ".join(c["name"].split(" ")[1:]), "weight": w,
               "price": round(w * p * c["multiplier"]), "transit": c["transit"]}
              for p in per_kg for c in table["international"] if c["active"] for w in slabs]
    for kind, items in (("zone", zones), ("zone_rate", prices)):
        db.execute(insert(AdminRow), [{**_columns(kind, d), "position": i + 1} for i, d in enumerate(items)])
    db.commit()
    return {"zones": len(zones), "rates": len(prices)}


# ---------- settings ----------
class DomesticSettingsIn(BaseModel):
    divisor: float = Field(gt=0, le=100_000)
    rounding: Literal["none", "0.5", "1"]
    min_weight: float = Field(gt=0, le=1000)
    gst: float = Field(ge=0, le=100)
    fuel: float = Field(ge=0, le=500)


@router.get("/domestic-settings")
def get_domestic(db: Session = Depends(get_db)):
    return pricing.domestic_settings(db)


@router.put("/domestic-settings")
def put_domestic(body: DomesticSettingsIn, db: Session = Depends(get_db)):
    _set(db, "domestic", body.model_dump_json()); db.commit()
    return body


class SiteIn(BaseModel):
    """Every field is optional, so a form can save only its own part."""
    name: str | None = Field(default=None, min_length=2, max_length=60)
    logo: rows.Image | None = None
    hero_image: rows.Image | None = None
    about_image: rows.Image | None = None
    instagram: rows.Link | None = None
    facebook: rows.Link | None = None
    whatsapp: str | None = Field(default=None, pattern=r"^[0-9]{10,15}$")
    phone: str | None = Field(default=None, pattern=r"^\+?[0-9 ()-]{6,25}$")
    email: str | None = Field(default=None, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=255)
    strip_on: bool | None = None
    color_dark: rows.Colour | None = None
    color_main: rows.Colour | None = None
    color_accent: rows.Colour | None = None
    color_bg: rows.Colour | None = None
    color_soft: rows.Colour | None = None
    color_card: rows.Colour | None = None
    color_line: rows.Colour | None = None
    color_text: rows.Colour | None = None
    color_header: rows.Colour | None = None
    color_top_text: rows.Colour | None = None
    color_hero_text: rows.Colour | None = None
    color_foot_text: rows.Colour | None = None
    color_btn_text: rows.Colour | None = None
    color_wa: rows.Colour | None = None
    color_strip: rows.Colour | None = None
    color_strip_text: rows.Colour | None = None
    shop_name: str | None = Field(default=None, min_length=2, max_length=40)
    # Empty: the same as the dark colour
    color_head: rows.ColourOrEmpty | None = None
    color_top: rows.ColourOrEmpty | None = None
    color_header_text: rows.ColourOrEmpty | None = None
    color_hero: rows.ColourOrEmpty | None = None
    color_foot: rows.ColourOrEmpty | None = None
    color_accent_text: rows.ColourOrEmpty | None = None
    legal_name: str | None = Field(default=None, max_length=160)
    strip: str | None = Field(default=None, max_length=200)
    topline: str | None = Field(default=None, max_length=200)
    hero_badge: str | None = Field(default=None, max_length=120)
    hero_title: str | None = Field(default=None, min_length=1, max_length=120)
    hero_accent: str | None = Field(default=None, max_length=120)
    hero_text: str | None = Field(default=None, max_length=400)
    hero_points: str | None = Field(default=None, max_length=600)
    hero_button: str | None = Field(default=None, min_length=1, max_length=60)
    about_title: str | None = Field(default=None, max_length=200)
    about_text: str | None = Field(default=None, max_length=5000)
    shop_address: str | None = Field(default=None, max_length=500)
    footer_text: str | None = Field(default=None, max_length=500)


class SliderIn(BaseModel):
    show: bool
    auto: bool
    dots: bool
    heading: str = Field(default="", max_length=120)
    seconds: float = Field(ge=1, le=60)


@router.get("/site")
def get_site(db: Session = Depends(get_db)):
    return site.site(db)


@router.put("/site")
def put_site(body: SiteIn, db: Session = Depends(get_db)):
    _set(db, "site", json.dumps({**site.site(db), **body.model_dump(exclude_none=True)})); db.commit()
    return site.site(db)


class SectionIn(BaseModel):
    key: str = Field(pattern=r"^[a-z]{2,20}$")
    on: bool = True
    badge: str = Field(default="", max_length=120)
    title: str = Field(default="", max_length=200)
    accent: str = Field(default="", max_length=120)
    text: str = Field(default="", max_length=2000)
    image: rows.Image = ""
    c_bg: rows.ColourOrEmpty = ""
    c_head: rows.ColourOrEmpty = ""
    c_text: rows.ColourOrEmpty = ""


class HomeIn(BaseModel):
    sections: list[SectionIn] = Field(min_length=1, max_length=40)


@router.put("/home")
def put_home(body: HomeIn, db: Session = Depends(get_db)):
    if len({s.key for s in body.sections}) != len(body.sections):
        raise HTTPException(422, "A section is in the list twice.")
    _set(db, "home", json.dumps([s.model_dump() for s in body.sections])); db.commit()
    return {"message": "Saved."}


class PageIn(BaseModel):
    title: str = Field(default="", max_length=200)
    text: str = Field(default="", max_length=60_000)
    colors: dict[Literal["bg", "card", "head", "text", "main", "accent"], rows.ColourOrEmpty] = {}


@router.put("/pages/{key}")
def put_page(key: Literal["rate", "shopza", "offers", "videos", "track", "blog", "terms", "privacy", "account", "vendor"], body: PageIn, db: Session = Depends(get_db)):
    _set(db, "pages", json.dumps({**(site.saved(db, "pages") or {}), key: body.model_dump()})); db.commit()
    return {"message": "Saved."}


@router.get("/slider")
def get_slider(db: Session = Depends(get_db)):
    return site.slider(db)


@router.put("/slider")
def put_slider(body: SliderIn, db: Session = Depends(get_db)):
    _set(db, "slider", body.model_dump_json()); db.commit()
    return body


@public.get("/site-content")
def site_content(db: Session = Depends(get_db)):
    """Everything the website shows from the admin panel. A missing list means: use the built-in content."""
    found: dict = {k: None for k in rows.SITE_KINDS}
    for r in db.scalars(select(AdminRow).where(AdminRow.kind.in_(rows.SITE_KINDS)).order_by(AdminRow.position, AdminRow.id)):
        found[r.kind] = found[r.kind] or []
        if r.active:
            found[r.kind].append(rows.out(r))
    found["banner"] = found["banner"] and sorted(found["banner"], key=lambda b: b["order"])
    _settings = db.scalars(select(Setting).where(Setting.key.in_(("site", "slider", "home", "pages")))).all()  # one trip: the lines below reuse these
    zones = db.execute(select(AdminRow.data, AdminRow.active).where(AdminRow.kind == "zone")).all()
    def names(on):
        found = [json.loads(d) for d, a in zones if a == on]
        return [d["country"] for d in sorted(found, key=lambda d: (d["order"] or 100_001, d["country"]))]

    return {**found, "countries": names(True), "countries_off": names(False), "site": site.site(db), "slider": site.slider(db),
            "home": site.saved(db, "home"), "pages": site.saved(db, "pages") or {}}


# ---------- vendors ----------
class VendorIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    company: str = Field(min_length=1, max_length=160)
    email: str
    phone: str = Field(default="", max_length=20)
    password: str = Field(default="", max_length=128)  # only for a new account
    discount: float = Field(default=0, ge=0, le=90)
    notes: str = Field(default="", max_length=2000)
    active: bool = True

    _email = field_validator("email")(_check_email)


@router.get("/vendors")
def vendors(db: Session = Depends(get_db)):
    stats = {u: (n, t) for u, n, t in db.execute(select(Booking.user_id, func.count(), func.sum(Booking.estimated_price))
                                                .join(Vendor, Vendor.user_id == Booking.user_id)
                                                .where(Booking.status != "cancelled", Booking.created_at >= Vendor.created_at).group_by(Booking.user_id))}
    return [{"id": v.id, "code": v.code, "name": v.user.name, "email": v.user.email, "phone": v.user.phone, "company": v.company,
             "notes": v.notes, "discount": v.discount, "active": v.active, "created_at": _dt(v.created_at),
             "bookings": stats.get(v.user_id, (0, 0))[0], "revenue": int(stats.get(v.user_id, (0, 0))[1] or 0)}
            for v in db.scalars(select(Vendor).options(joinedload(Vendor.user)).order_by(Vendor.id.desc()))]


@router.post("/vendors", status_code=201)
def create_vendor(body: VendorIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    linked = user is not None
    if linked and db.scalar(select(Vendor.id).where(Vendor.user_id == user.id)):
        raise HTTPException(409, "This email is already a vendor.")
    if not linked:
        if len(body.password) < 8:
            raise HTTPException(422, "This is a new account, so set a password with at least 8 characters.")
        user = User(name=body.name, email=body.email, phone=body.phone, password_hash=hash_password(body.password))
        db.add(user); db.flush()
    db.add(Vendor(user_id=user.id, code=f"VND-{secrets.token_hex(4).upper()}", company=body.company, notes=body.notes,
                  discount=body.discount, active=body.active))
    db.commit()
    return {"message": "Vendor created on their existing account. Their password did not change." if linked else "Vendor account created."}


@router.put("/vendors/{vendor_id}")
def update_vendor_account(vendor_id: int, body: VendorIn, db: Session = Depends(get_db)):
    v = db.get(Vendor, vendor_id)
    if v is None:
        raise HTTPException(404, "Vendor not found.")
    if body.email != v.user.email:
        raise HTTPException(409, "The email cannot change. Create a new vendor for another email.")
    v.company, v.notes, v.discount, v.active = body.company, body.notes, body.discount, body.active
    v.user.name, v.user.phone = body.name, body.phone
    db.commit()
    return {"message": "Saved."}


# ---------- users ----------
class UserIn(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    phone: str | None = Field(default=None, max_length=20)
    is_active: bool | None = None


@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserIn, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if u is None:
        raise HTTPException(404, "User not found.")
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(u, k, v)
    db.commit()
    return {"message": "Saved."}


# ---------- domestic leads ----------
@router.get("/domestic-leads")
def domestic_leads(db: Session = Depends(get_db)):
    out = []
    for r in db.scalars(select(QuoteRequest).where(QuoteRequest.shipment_type == "domestic").order_by(QuoteRequest.id.desc()).limit(1000)):
        best = min(json.loads(r.quotes or "[]"), key=lambda x: x["price"], default=None)
        out.append({"id": r.id, "name": r.name, "phone": r.phone, "route": r.destination.split(" to "), "weight_kg": r.weight_kg,
                    "price": best and best["price"], "carrier": best and best["carrier"], "status": r.status, "created_at": _dt(r.created_at)})
    return out


class LeadIn(BaseModel):
    contacted: bool


@router.patch("/quote-requests/{quote_id}")
def mark_lead(quote_id: int, body: LeadIn, db: Session = Depends(get_db)):
    r = db.get(QuoteRequest, quote_id)
    if r is None:
        raise HTTPException(404, "Lead not found.")
    if r.status == "selected":
        raise HTTPException(409, "This customer already booked.")
    r.status = "contacted" if body.contacted else "completed"
    db.commit()
    return {"status": r.status}


# ---------- reserved tracking IDs ----------
@router.get("/reserved-tracking")
def reserved(db: Session = Depends(get_db)):
    items = db.execute(select(ReservedTracking, Booking.receiver_name).outerjoin(Booking, Booking.id == ReservedTracking.booking_id)
                       .order_by(ReservedTracking.id.desc()).limit(5000))
    return [{"id": r.id, "awb": r.awb, "status": r.status, "booking_id": r.booking_id, "receiver": name or "",
             "used_at": _dt(r.used_at), "created_at": _dt(r.created_at)} for r, name in items]


class GenerateIn(BaseModel):
    count: int = Field(ge=1, le=1000)


@router.post("/reserved-tracking", status_code=201)
def generate(body: GenerateIn, db: Session = Depends(get_db)):
    made: set[str] = set()
    while len(made) < body.count:
        batch = {f"{PREFIX}{random.SystemRandom().randint(100_000_000, 999_999_999)}" for _ in range(body.count - len(made))}
        for col in (Booking.awb, ReservedTracking.awb):
            batch -= set(db.scalars(select(col).where(col.in_(batch))))
        made |= batch
    now = datetime.now(timezone.utc)
    db.execute(insert(ReservedTracking), [{"awb": a, "status": "reserved", "created_at": now} for a in sorted(made)])
    db.commit()
    return {"ids": sorted(made)}


class ReservedIn(BaseModel):
    cancelled: bool


@router.patch("/reserved-tracking/{row_id}")
def cancel_reserved(row_id: int, body: ReservedIn, db: Session = Depends(get_db)):
    r = db.get(ReservedTracking, row_id)
    if r is None:
        raise HTTPException(404, "Tracking ID not found.")
    if r.status == "used":
        raise HTTPException(409, "This ID is already on a booking.")
    r.status = "cancelled" if body.cancelled else "reserved"
    db.commit()
    return {"status": r.status}
