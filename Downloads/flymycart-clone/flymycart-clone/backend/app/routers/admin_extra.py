"""Admin panel: quote requests, coupons, wallets, rates, payments, settings, search."""
import base64
import hashlib
import json
from typing import Literal

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from .. import rates
from ..config import ADMIN_EMAIL, ADMIN_PASSWORD_RESET, JWT_SECRET
from ..database import get_db
from ..models import (Booking, Coupon, Enquiry, Offer, Payment, Product, QuoteRequest, Setting, User,
                      WalletTransaction)
from ..security import create_admin_token, hash_password
from .admin import admin_password_ok, require_admin_token, token_version

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin_token)])


def _dt(v):
    return v.isoformat() if v else None


def _set(db: Session, key: str, value: str):
    row = db.get(Setting, key)
    if row:
        row.value = value
    else:
        db.add(Setting(key=key, value=value))


# ---------- account ----------
@router.get("/me")
def me():
    return {"email": ADMIN_EMAIL, "reset_mode": ADMIN_PASSWORD_RESET}


class PasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)
    sign_out_others: bool = True


@router.post("/password")
def change_password(body: PasswordIn, db: Session = Depends(get_db)):
    if not admin_password_ok(db, body.current_password):
        raise HTTPException(400, "The current password is wrong.")
    if not any(c.isalpha() for c in body.new_password) or not any(c.isdigit() for c in body.new_password):
        raise HTTPException(422, "Use at least one letter and one number.")
    if ADMIN_PASSWORD_RESET:
        raise HTTPException(409, "Remove ADMIN_PASSWORD_RESET from the server settings first, then change the password.")
    _set(db, "admin_password_hash", hash_password(body.new_password))
    version = token_version(db)
    if body.sign_out_others:
        version += 1
        _set(db, "admin_token_version", str(version))
    db.commit()
    return {"message": "Password changed.", "access_token": create_admin_token(version)}


# ---------- search ----------
@router.get("/search")
def search(q: str = "", db: Session = Depends(get_db)):
    q = q.strip()[:80]
    if len(q) < 2:
        return []
    like = f"%{q}%"
    out = [{"tab": "bookings", "q": b.awb, "title": b.awb, "sub": f"{b.user.name if b.user else ''} {b.destination_country}".strip()}
           for b in db.scalars(select(Booking).outerjoin(User).where(or_(
               Booking.awb.ilike(like), Booking.phone.ilike(like), Booking.receiver_name.ilike(like), User.name.ilike(like),
               User.email.ilike(like), Booking.destination_country.ilike(like))).order_by(Booking.id.desc()).limit(6))]
    out += [{"tab": "users", "q": u.email, "title": u.name, "sub": u.email} for u in db.scalars(
        select(User).where(or_(User.name.ilike(like), User.email.ilike(like), User.phone.ilike(like))).limit(5))]
    out += [{"tab": "shopza", "q": p.name, "title": p.name, "sub": f"Product, ₹{p.price}"} for p in db.scalars(
        select(Product).where(Product.name.ilike(like)).limit(4))]
    for model, tab in ((Coupon, "coupons"), (Offer, "offers")):
        out += [{"tab": tab, "q": c.code, "title": c.code, "sub": c.title} for c in db.scalars(
            select(model).where(or_(model.code.ilike(like), model.title.ilike(like))).limit(3))]
    return out


# ---------- quote requests (price checks + customer care messages) ----------
@router.get("/quote-requests")
def quote_requests(db: Session = Depends(get_db)):
    instant = [{"id": f"q{r.id}", "type": "instant", "customer": r.name, "phone": r.phone, "email": "",
                "destination": r.destination, "category": r.category, "weight_kg": r.weight_kg, "subject": "", "message": "",
                "status": r.status, "quotes": json.loads(r.quotes or "[]"), "created_at": _dt(r.created_at)}
               for r in db.scalars(select(QuoteRequest).order_by(QuoteRequest.id.desc()).limit(1000))]
    care = [{"id": f"e{e.id}", "type": "care", "customer": e.name, "phone": e.phone, "email": e.email,
             "destination": "", "category": "", "weight_kg": None, "subject": e.subject, "message": e.message,
             "status": "completed" if e.handled else "pending", "quotes": [], "created_at": _dt(e.created_at)}
            for e in db.scalars(select(Enquiry).order_by(Enquiry.id.desc()).limit(1000))]

    def count(model, *where):
        return db.scalar(select(func.count()).select_from(model).where(*where)) or 0
    n_instant, n_care = count(QuoteRequest), count(Enquiry)
    return {"total": n_instant + n_care, "instant": n_instant, "care": n_care,
            "pending": count(Enquiry, Enquiry.handled.is_(False)),
            "selected": count(QuoteRequest, QuoteRequest.status == "selected"),
            "items": sorted(instant + care, key=lambda x: x["created_at"] or "", reverse=True)}


@router.delete("/quote-requests/{quote_id}")
def delete_quote(quote_id: int, db: Session = Depends(get_db)):
    r = db.get(QuoteRequest, quote_id)
    if r is None:
        raise HTTPException(404, "Quote request not found.")
    db.delete(r); db.commit()
    return {"message": "Quote request deleted."}


# ---------- coupons ----------
DATE = r"^(\d{4}-\d{2}-\d{2})?$"


class CouponIn(BaseModel):
    code: str = Field(min_length=1, max_length=40)
    title: str = Field(min_length=1, max_length=160)
    description: str = ""
    discount_type: Literal["percent", "fixed"] = "percent"
    discount_value: int = Field(gt=0, le=1_000_000)
    min_order: int = Field(default=0, ge=0, le=100_000_000)
    max_discount: int = Field(default=0, ge=0, le=100_000_000)
    usage_limit: int = Field(default=0, ge=0, le=100_000_000)
    valid_from: str = Field(default="", pattern=DATE)
    valid_to: str = Field(default="", pattern=DATE)
    is_active: bool = True


def coupon_out(c: Coupon):
    return {"id": c.id, "used_count": c.used_count, **{k: getattr(c, k) for k in CouponIn.model_fields}}


def _coupon_data(body: CouponIn, db: Session, skip_id: int = 0) -> dict:
    data = body.model_dump()
    data["code"] = data["code"].strip().upper()
    if not data["code"]:
        raise HTTPException(422, "Enter a coupon code.")
    if body.discount_type == "percent" and body.discount_value > 100:
        raise HTTPException(422, "A percentage discount cannot be more than 100.")
    if body.valid_from and body.valid_to and body.valid_to < body.valid_from:
        raise HTTPException(422, "The end date is before the start date.")
    if db.scalar(select(Coupon).where(Coupon.code == data["code"], Coupon.id != skip_id)):
        raise HTTPException(409, "A coupon with this code already exists.")
    if db.scalar(select(Offer).where(Offer.code == data["code"])):
        raise HTTPException(409, "An offer already uses this code.")
    return data


@router.get("/coupons")
def list_coupons(db: Session = Depends(get_db)):
    return [coupon_out(c) for c in db.scalars(select(Coupon).order_by(Coupon.id.desc()))]


@router.post("/coupons", status_code=201)
def create_coupon(body: CouponIn, db: Session = Depends(get_db)):
    c = Coupon(**_coupon_data(body, db))
    db.add(c); db.commit(); db.refresh(c)
    return coupon_out(c)


@router.put("/coupons/{coupon_id}")
def update_coupon(coupon_id: int, body: CouponIn, db: Session = Depends(get_db)):
    c = db.get(Coupon, coupon_id)
    if c is None:
        raise HTTPException(404, "Coupon not found.")
    for k, v in _coupon_data(body, db, coupon_id).items():
        setattr(c, k, v)
    db.commit(); db.refresh(c)
    return coupon_out(c)


@router.delete("/coupons/{coupon_id}")
def delete_coupon(coupon_id: int, db: Session = Depends(get_db)):
    c = db.get(Coupon, coupon_id)
    if c is None:
        raise HTTPException(404, "Coupon not found.")
    db.delete(c); db.commit()
    return {"message": "Coupon deleted."}


# ---------- wallets ----------
@router.get("/wallets")
def wallets(db: Session = Depends(get_db)):
    balances = dict(db.execute(select(WalletTransaction.user_id, func.sum(WalletTransaction.amount))
                               .group_by(WalletTransaction.user_id)).all())
    users = {u.id: u for u in db.scalars(select(User).order_by(User.id.desc()))}
    recent = db.scalars(select(WalletTransaction).order_by(WalletTransaction.id.desc()).limit(200))
    return {"wallets": [{"user_id": u.id, "name": u.name, "email": u.email, "phone": u.phone,
                         "balance": int(balances.get(u.id) or 0), "created_at": _dt(u.created_at)} for u in users.values()],
            "transactions": [{"id": t.id, "name": users[t.user_id].name if t.user_id in users else "", "amount": t.amount,
                              "note": t.note, "created_at": _dt(t.created_at)} for t in recent]}


class WalletIn(BaseModel):
    amount: int = Field(ge=-1_000_000, le=1_000_000)  # stops typing mistakes from creating huge balances
    note: str = Field(min_length=1, max_length=255)


@router.post("/wallets/{user_id}", status_code=201)
def change_wallet(user_id: int, body: WalletIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.id == user_id).with_for_update())  # one change at a time
    if user is None:
        raise HTTPException(404, "User not found.")
    if body.amount == 0:
        raise HTTPException(422, "Enter an amount.")
    balance = int(db.scalar(select(func.coalesce(func.sum(WalletTransaction.amount), 0))
                            .where(WalletTransaction.user_id == user_id)))
    if balance + body.amount < 0:
        raise HTTPException(409, f"The wallet only has ₹{balance}.")
    db.add(WalletTransaction(user_id=user_id, amount=body.amount, note=body.note.strip()))
    db.commit()
    return {"balance": balance + body.amount}


# ---------- rates (used by every quote on the website and the app) ----------
@router.get("/rates")
def get_rates(db: Session = Depends(get_db)):
    return rates.load_table(db)


class CarrierIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    transit: str = Field(min_length=1, max_length=40)
    multiplier: float = Field(gt=0, le=20)
    active: bool = True


class RatesIn(BaseModel):
    countries: dict[str, int] | None = None
    default_per_kg: int | None = Field(default=None, gt=0, le=100_000)
    domestic_per_kg: int | None = Field(default=None, gt=0, le=100_000)
    international: list[CarrierIn] | None = None
    domestic: list[CarrierIn] | None = None


@router.put("/rates")
def save_rates(body: RatesIn, db: Session = Depends(get_db)):
    data = {k: v for k, v in body.model_dump().items() if v is not None}
    for country, price in data.get("countries", {}).items():
        if not 0 < price <= 100_000:
            raise HTTPException(422, f"Enter a price between 1 and 100000 for {country}.")
    for key in ("international", "domestic"):
        if key in data and not any(c["active"] for c in data[key]):
            raise HTTPException(422, "Keep at least one carrier on in each group.")
    table = rates.load_table(db)
    table["countries"].update(data.pop("countries", {}))
    table.update(data)
    _set(db, "rates", json.dumps(table))
    db.commit()
    return table


# ---------- payments ----------
def _box() -> Fernet:
    if JWT_SECRET == "dev-only-secret-change-me":
        raise HTTPException(503, "Set JWT_SECRET on the server before saving payment keys.")
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(b"payments:" + JWT_SECRET.encode()).digest()))


def _pay(db: Session) -> dict:
    row = db.get(Setting, "razorpay")
    return json.loads(row.value) if row else {}


@router.get("/payments")
def payments(db: Session = Depends(get_db)):
    s = _pay(db)
    row = db.get(Setting, "razorpay")

    def total(kind, status):
        return db.scalar(select(func.coalesce(func.sum(Payment.amount), 0)).where(Payment.type == kind, Payment.status == status)) or 0
    collected, refunded = total("payment", "captured"), total("refund", "refunded")
    return {
        "settings": {"key_id": s.get("key_id", ""), "business_name": s.get("business_name", "Fly My Cart Courier"),
                     "has_secret": bool(s.get("secret")), "updated_at": _dt(row.updated_at) if row else None},
        "summary": {"collected": collected, "refunded": refunded, "net": collected - refunded,
                    "failed": db.scalar(select(func.count()).select_from(Payment).where(Payment.status == "failed")) or 0},
        "transactions": [{"id": p.id, "awb": p.awb, "type": p.type, "amount": p.amount, "status": p.status, "method": p.method,
                          "reference": p.reference, "created_at": _dt(p.created_at)}
                         for p in db.scalars(select(Payment).order_by(Payment.id.desc()).limit(300))]}


class PaymentSettingsIn(BaseModel):
    key_id: str = Field(default="", max_length=60, pattern=r"^(rzp_(live|test)_\w+)?$")
    key_secret: str = Field(default="", max_length=200)  # blank = keep the saved one
    business_name: str = Field(default="Fly My Cart Courier", max_length=120)


@router.put("/payments/settings")
def save_payment_settings(body: PaymentSettingsIn, db: Session = Depends(get_db)):
    s = _pay(db)
    if body.key_id != s.get("key_id", "") and not body.key_secret:
        s.pop("secret", None)  # a secret belongs to one key ID
    s.update(key_id=body.key_id, business_name=body.business_name)
    if body.key_secret:
        s["secret"] = _box().encrypt(body.key_secret.strip().encode()).decode()
    _set(db, "razorpay", json.dumps(s))
    db.commit()
    return {"message": "Saved.", "has_secret": bool(s.get("secret"))}


@router.post("/payments/test")
def test_payment_keys(db: Session = Depends(get_db)):
    s = _pay(db)
    if not s.get("key_id") or not s.get("secret"):
        raise HTTPException(409, "Save the key ID and key secret first.")
    try:
        secret = _box().decrypt(s["secret"].encode()).decode()
    except InvalidToken:
        raise HTTPException(409, "The saved secret can no longer be read. Enter it again.")
    try:  # read-only call, moves no money
        r = httpx.get("https://api.razorpay.com/v1/payments?count=1", auth=(s["key_id"], secret), timeout=10)
    except httpx.HTTPError:
        raise HTTPException(502, "Could not reach Razorpay. Try again.")
    if r.status_code == 401:
        raise HTTPException(400, "Razorpay rejected these keys.")
    if r.status_code != 200:
        raise HTTPException(502, f"Razorpay answered with an error ({r.status_code}).")
    return {"message": "Keys work."}
