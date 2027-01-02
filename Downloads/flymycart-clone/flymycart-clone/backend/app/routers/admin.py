"""Admin panel API: password login + full control of all database content.

Login: POST /api/admin/login {password} checked (constant-time) against the
ADMIN_PASSWORD env var. Returns a 12-hour admin JWT. Every other /api/admin/*
endpoint requires that token (Authorization: Bearer <token>).
"""
import hmac
import json
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session, joinedload, selectinload

from .. import booking_money, documents, store, wallet
from ..config import ADMIN_PASSWORD, ADMIN_PASSWORD_RESET
from ..database import get_db
from ..models import (
    BOOKING_SIDE_STATUSES, BOOKING_STATUSES, Booking, Coupon, Enquiry, Offer, Product, ShopzaOrder,
    Payment, ReservedTracking, SeoPage, Setting, ShopzaOrderItem, TrackingEvent, User, Vendor, VendorApplication, WalletTransaction,
)
from ..coupons import count_use, discount_of, find
from ..security import create_admin_token, is_admin_token, verify_password
from .shopza import product_rows

router = APIRouter(prefix="/api/admin", tags=["admin"])


def token_version(db: Session) -> int:
    """Goes up when the admin signs out all devices, which cancels older tokens."""
    row = db.get(Setting, "admin_token_version")
    return int(row.value) if row else 0


def admin_password_ok(db: Session, password: str) -> bool:
    row = None if ADMIN_PASSWORD_RESET else db.get(Setting, "admin_password_hash")
    if row:
        return verify_password(password, row.value)
    return bool(ADMIN_PASSWORD) and hmac.compare_digest(password.encode(), ADMIN_PASSWORD.encode())


def require_admin_token(authorization: str | None = Header(default=None), db: Session = Depends(get_db)):
    token = authorization[7:] if authorization and authorization.startswith("Bearer ") else None
    if not token or not is_admin_token(token, token_version(db)):
        raise HTTPException(status_code=401, detail="Admin login required.")
    return True


class AdminLoginIn(BaseModel):
    password: str


@router.post("/login")
def admin_login(body: AdminLoginIn, db: Session = Depends(get_db)):
    if not ADMIN_PASSWORD:
        raise HTTPException(status_code=503, detail="Admin password is not configured on the server (ADMIN_PASSWORD).")
    if not admin_password_ok(db, body.password):
        raise HTTPException(status_code=401, detail="Wrong admin password.")
    return {"access_token": create_admin_token(token_version(db)), "token_type": "bearer"}


# ---------- helpers ----------
def _dt(v):
    return v.isoformat() if v else None


def booking_out(b: Booking):
    return {
        "id": b.id, "awb": b.awb, "user_id": b.user_id,
        "user_name": b.user.name if b.user else "", "user_email": b.user.email if b.user else "",
        "shipment_type": b.shipment_type, "carrier": b.carrier, "category": b.category,
        "origin": b.origin, "destination_country": b.destination_country,
        "pickup_pincode": b.pickup_pincode, "delivery_pincode": b.delivery_pincode,
        "weight_kg": b.weight_kg, "chargeable_weight_kg": b.chargeable_weight_kg,
        "length_cm": b.length_cm, "width_cm": b.width_cm, "height_cm": b.height_cm,
        "estimated_price": b.estimated_price, "phone": b.phone,
        "pickup_address": b.pickup_address, "receiver_name": b.receiver_name,
        "receiver_address": b.receiver_address, "status": b.status,
        "insurance": b.insurance, "payment_status": b.payment_status, "payment_method": b.payment_method,
        "coupon_code": b.coupon_code, "discount": b.discount, "sender_name": b.sender_name, "receiver_phone": b.receiver_phone, "notes": b.notes,
        "quoted_rate": b.quoted_rate, "gst_percent": b.gst_percent, "gst": b.gst, "wallet_paid": b.wallet_paid, "price_was": b.price_was, "document_name": b.document_name,
        "created_at": _dt(b.created_at),
        "events": [{"id": e.id, "status": e.status, "description": e.description,
                    "location": e.location, "created_at": _dt(e.created_at)} for e in b.events],
    }


def product_out(p: Product):
    return {"id": p.id, "name": p.name, "brand": p.brand, "tag": p.tag,
            "description": p.description, "price": p.price, "mrp": p.mrp,
            "image": p.image, "rating": p.rating, "is_active": p.is_active,
            "stock": p.stock or 0, "category": p.category, "unit": p.unit, "sample": p.sample, "weight_kg": p.weight_kg}


def offer_out(o: Offer):
    return {"id": o.id, "code": o.code, "title": o.title, "description": o.description,
            "discount_percent": o.discount_percent, "valid_from": o.valid_from,
            "valid_to": o.valid_to, "is_active": o.is_active,
            "image_url": getattr(o, "image_url", "") or ""}


def order_out(o: ShopzaOrder):
    return {"id": o.id, "user_id": o.user_id,
            "user_name": o.user.name if o.user else "", "user_email": o.user.email if o.user else "",
            "total": o.total, "status": o.status, "payment_status": o.payment_status,
            "payment_method": o.payment_method, "delivery_country": o.delivery_country,
            "note": o.note, "created_at": _dt(o.created_at), "goods": o.goods, "discount": o.discount, "coupon_code": o.coupon_code, "shipping": o.shipping,
            "shipping_method": o.shipping_method, "handling": o.handling, "address": json.loads(o.address) if o.address else None,
            "events": json.loads(o.events or "[]"), "payment_ref": o.payment_ref, "wallet_paid": o.wallet_paid, "wallet_returned": o.wallet_returned,
            "items": [{"product_id": i.product_id, "product_name": i.product_name,
                       "unit_price": i.unit_price, "quantity": i.quantity} for i in o.items]}


# ---------- dashboard ----------
@router.get("/stats", dependencies=[Depends(require_admin_token)])
def stats(db: Session = Depends(get_db)):
    def count(model, *where):
        return select(func.count()).select_from(model).where(*where).scalar_subquery()
    numbers = {
        "users": count(User), "bookings": count(Booking), "bookings_pending": count(Booking, Booking.status == "booked"),
        "bookings_active": count(Booking, Booking.status.not_in(["delivered", "cancelled"])),
        "products": count(Product), "products_active": count(Product, Product.is_active),
        "orders": count(ShopzaOrder), "offers": count(Offer), "offers_active": count(Offer, Offer.is_active),
        "enquiries": count(Enquiry), "enquiries_unhandled": count(Enquiry, Enquiry.handled.is_(False)),
        "vendor_applications": count(VendorApplication),
        "vendor_pending": count(VendorApplication, VendorApplication.status == "pending"),
        "revenue_orders_total": select(func.coalesce(func.sum(ShopzaOrder.total), 0)).scalar_subquery(),
        "seo_pages": count(SeoPage), "seo_pages_published": count(SeoPage, SeoPage.status == "published"),
    }
    row = db.execute(select(*(q.label(k) for k, q in numbers.items()))).one()  # one trip to the database
    return {**row._mapping, "booking_statuses": BOOKING_STATUSES + BOOKING_SIDE_STATUSES}


# ---------- bookings ----------
@router.get("/bookings", dependencies=[Depends(require_admin_token)])
def list_bookings(db: Session = Depends(get_db)):
    return [booking_out(b) for b in db.scalars(select(Booking).options(joinedload(Booking.user), selectinload(Booking.events)).order_by(Booking.id.desc())).all()]


class BookingUpdateIn(BaseModel):
    status: str | None = None
    carrier: str | None = None
    estimated_price: int | None = Field(default=None, ge=0, le=100_000_000)
    insurance: bool | None = None
    payment_status: Literal["unpaid", "paid", "refunded"] | None = None
    payment_method: Literal["cod", "cash", "upi", "card", "bank", "razorpay", "wallet", "wallet_cod"] | None = None
    from_wallet: bool = False  # take the open amount from the customer's wallet
    payment_reference: str = Field(default="", max_length=80)
    coupon_code: str | None = Field(default=None, max_length=40)
    reserved_awb: str = Field(default="", max_length=32)  # swap in a pre-printed tracking ID
    location: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=255)


@router.patch("/bookings/{booking_id}", dependencies=[Depends(require_admin_token)])
def update_booking(booking_id: int, body: BookingUpdateIn, db: Session = Depends(get_db)):
    if owner := db.scalar(select(Booking.user_id).where(Booking.id == booking_id)):
        wallet.lock(db, owner)
    b = db.get(Booking, booking_id, with_for_update={"of": Booking})
    if b is None:
        raise HTTPException(404, "Booking not found.")
    price_before, status_before = b.estimated_price, b.payment_status
    if body.carrier is not None:
        b.carrier = body.carrier
    changes_price = (body.estimated_price is not None and body.estimated_price != b.estimated_price) or (
        body.coupon_code is not None and body.coupon_code.strip().upper() != b.coupon_code)
    if changes_price and b.payment_status != "unpaid" and not (b.payment_method == "wallet" and b.payment_status == "paid"):
        raise HTTPException(409, "This booking is already paid, so the price and coupon cannot change.")
    if body.insurance is not None:
        b.insurance = body.insurance
    if body.payment_method is not None and body.payment_method != b.payment_method:
        if b.payment_method == "wallet" and b.wallet_paid or body.payment_method in ("wallet", "wallet_cod"):
            raise HTTPException(409, "Wallet payments are made by the customer on the booking page. To give the money back, cancel the booking.")
        b.payment_method = body.payment_method
    if body.estimated_price is not None and body.estimated_price != b.estimated_price:
        booking_money.set_total(b, body.estimated_price)
    code = (body.coupon_code or "").strip().upper()
    if body.coupon_code is not None and code != b.coupon_code:
        if b.coupon_code:  # take the old coupon off first
            count_use(find(db, b.coupon_code), -1)
            b.estimated_price += b.discount
            b.coupon_code, b.discount = "", 0
            if b.quoted_rate:
                booking_money.reprice(b)
        if code:
            off, problem, coupon = discount_of(db, code, b.quoted_rate or b.estimated_price, lock=True)
            if coupon is None:
                raise HTTPException(404, f"Code {code} was not found in Coupons or Offers.")
            if problem:
                raise HTTPException(409, problem)
            count_use(coupon, 1)
            b.coupon_code, b.discount = code, off
            b.estimated_price -= off
            if b.quoted_rate:
                booking_money.reprice(b)
    if b.estimated_price != price_before:
        booking_money.price_changed(db, b, price_before)
    if body.from_wallet:
        if b.payment_status != "unpaid" or "cancelled" in (b.status, body.status):
            raise HTTPException(409, "There is nothing to take from the wallet for this booking.")
        booking_money.pay_from_wallet(db, b)
    # The form sends the old status again. After a price change that is not a wish to change it.
    if body.payment_status is not None and body.payment_status not in (status_before, b.payment_status):
        if body.payment_status == "refunded" and b.payment_status != "paid":
            raise HTTPException(409, "Only a paid booking can be refunded.")
        if body.payment_status == "unpaid":  # correcting a mistake: remove the record it created
            last = db.scalar(select(Payment).where(Payment.awb == b.awb, Payment.method != "wallet").order_by(Payment.id.desc()).limit(1))
            if b.payment_status == "refunded":
                raise HTTPException(409, "This booking is already refunded.")
            if b.payment_method == "wallet":
                raise HTTPException(409, "The customer paid from the wallet. To give the money back, cancel the booking.")
            if last:
                db.delete(last)
        else:
            if b.estimated_price > b.wallet_paid:  # the part that did not come from the wallet
                db.add(Payment(awb=b.awb, type="refund" if body.payment_status == "refunded" else "payment",
                           amount=b.estimated_price - b.wallet_paid, method=b.payment_method, reference=body.payment_reference,
                           status="refunded" if body.payment_status == "refunded" else "captured"))
            if body.payment_status == "refunded":
                booking_money.return_wallet_money(db, b)
        b.payment_status = body.payment_status
    if body.reserved_awb.strip():
        new = db.scalar(select(ReservedTracking).where(ReservedTracking.awb == body.reserved_awb.strip().upper()).with_for_update())
        if new is None or new.status != "reserved":
            raise HTTPException(409, "This tracking ID is not in the reserved list, or it is already used.")
        db.query(Payment).filter(Payment.awb == b.awb).update({"awb": new.awb})
        b.awb = new.awb
        new.status, new.booking_id, new.used_at = "used", b.id, datetime.now(timezone.utc)
    if body.status is not None and body.status != b.status:
        if body.status not in BOOKING_STATUSES + BOOKING_SIDE_STATUSES:
            raise HTTPException(422, f"Status must be one of {BOOKING_STATUSES + BOOKING_SIDE_STATUSES}")
        b.status = body.status
        if body.status == "cancelled":
            booking_money.return_wallet_money(db, b)
        db.add(TrackingEvent(
            booking_id=b.id, status=body.status,
            description=body.description or body.status.replace("_", " ").title(),
            location=body.location))
    db.commit(); db.refresh(b)
    return booking_out(b)


@router.delete("/bookings/{booking_id}", dependencies=[Depends(require_admin_token)])
def delete_booking(booking_id: int, db: Session = Depends(get_db)):
    b = db.get(Booking, booking_id)
    if b is None:
        raise HTTPException(404, "Booking not found.")
    if b.wallet_paid and b.status != "delivered":
        raise HTTPException(409, "The customer paid from the wallet. Cancel the booking first, so the money goes back.")
    documents.remove(db, b)
    db.delete(b); db.commit()
    return {"message": "Booking deleted.", "id": booking_id}


@router.get("/bookings/{booking_id}/wallet", dependencies=[Depends(require_admin_token)])
def booking_wallet(booking_id: int, db: Session = Depends(get_db)):
    """What the customer of this booking has in the wallet"""
    b = db.get(Booking, booking_id)
    if b is None:
        raise HTTPException(404, "Booking not found.")
    return {"balance": wallet.balance(db, b.user_id)}


@router.get("/bookings/{booking_id}/document", dependencies=[Depends(require_admin_token)])
def open_document(booking_id: int, db: Session = Depends(get_db)):
    data, mime, _ = documents.load(db, booking_id)
    return Response(data, media_type=mime, headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Content-Disposition": "attachment"})


@router.delete("/bookings/{booking_id}/document", dependencies=[Depends(require_admin_token)])
def delete_document(booking_id: int, db: Session = Depends(get_db)):
    b = db.get(Booking, booking_id)
    if b is None:
        raise HTTPException(404, "Booking not found.")
    documents.remove(db, b)
    db.commit()
    return booking_out(b)


class BookingSettingsIn(BaseModel):
    gst: float = Field(ge=0, le=100)
    cod: bool
    wallet: bool


@router.get("/booking-settings", dependencies=[Depends(require_admin_token)])
def get_booking_settings(db: Session = Depends(get_db)):
    return booking_money.settings(db)


@router.put("/booking-settings", dependencies=[Depends(require_admin_token)])
def save_booking_settings(body: BookingSettingsIn, db: Session = Depends(get_db)):
    if not (body.cod or body.wallet):
        raise HTTPException(422, "Keep at least one way to pay.")
    db.merge(Setting(key="booking", value=json.dumps(body.model_dump())))
    db.commit()
    return body


# ---------- users ----------
@router.get("/users", dependencies=[Depends(require_admin_token)])
def list_users(db: Session = Depends(get_db)):
    spent = {i: (n, t) for i, n, t in db.execute(select(Booking.user_id, func.count(), func.sum(Booking.estimated_price))
                                                .where(Booking.status != "cancelled").group_by(Booking.user_id))}
    orders = dict(db.execute(select(ShopzaOrder.user_id, func.count()).group_by(ShopzaOrder.user_id)).all())
    vendor_ids = set(db.scalars(select(Vendor.user_id)))
    return [{"id": u.id, "name": u.name, "email": u.email, "phone": u.phone, "is_active": u.is_active, "is_vendor": u.id in vendor_ids,
             "is_admin": u.is_admin, "created_at": _dt(u.created_at),
             "bookings": spent.get(u.id, (0, 0))[0], "spent": int(spent.get(u.id, (0, 0))[1] or 0), "orders": orders.get(u.id, 0)}
            for u in db.scalars(select(User).order_by(User.id.desc())).all()]


@router.delete("/users/{user_id}", dependencies=[Depends(require_admin_token)])
def delete_user(user_id: int, db: Session = Depends(get_db)):
    u = db.get(User, user_id)
    if u is None:
        raise HTTPException(404, "User not found.")
    if db.scalar(select(Vendor.id).where(Vendor.user_id == user_id)):
        raise HTTPException(409, "This user is a vendor. Turn the account off instead.")
    if u.bookings or u.orders:
        raise HTTPException(409, "This user has bookings or orders, so the account cannot be deleted.")
    if db.scalar(select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(WalletTransaction.user_id == user_id)):
        raise HTTPException(409, "This user has money in the wallet. Deduct it first.")
    db.query(WalletTransaction).filter(WalletTransaction.user_id == user_id).delete()
    db.delete(u); db.commit()
    return {"message": "User deleted.", "id": user_id}


# ---------- products ----------
class ProductIn(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    brand: str = Field(default="Kanti Sweets", max_length=80)
    tag: str = Field(default="", max_length=60)
    description: str = ""
    price: int = Field(ge=0, le=100_000_000)
    mrp: int = Field(default=0, ge=0, le=100_000_000)
    image: str = Field(default="", max_length=3_000_000)
    rating: str = Field(default="", max_length=30)
    is_active: bool = True
    stock: int = Field(default=0, ge=0, le=100_000_000)
    category: str = Field(default="", max_length=120)
    unit: str = Field(default="", max_length=40)
    weight_kg: float = Field(default=0, ge=0, le=1000)


@router.get("/products", dependencies=[Depends(require_admin_token)])
def list_products(db: Session = Depends(get_db)):
    return product_rows(db, order=Product.id.desc())


@router.post("/products", status_code=201, dependencies=[Depends(require_admin_token)])
def create_product(body: ProductIn, db: Session = Depends(get_db)):
    if db.scalar(select(Product).where(Product.name == body.name)):
        raise HTTPException(409, "A product with this name already exists.")
    p = Product(**body.model_dump())
    db.add(p); db.commit(); db.refresh(p)
    return product_out(p)


@router.put("/products/{product_id}", dependencies=[Depends(require_admin_token)])
def update_product(product_id: int, body: ProductIn, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if p is None:
        raise HTTPException(404, "Product not found.")
    dup = db.scalar(select(Product).where(Product.name == body.name, Product.id != product_id))
    if dup:
        raise HTTPException(409, "A product with this name already exists.")
    new = body.model_dump()
    if body.image.startswith(f"/api/shopza/products/{product_id}/image"):
        del new["image"]  # the short link from the list: the uploaded picture did not change
    for k, v in new.items():
        setattr(p, k, v)
    p.sample = False  # the owner checked it
    db.commit(); db.refresh(p)
    return product_out(p)


@router.delete("/sample-products", dependencies=[Depends(require_admin_token)])
def delete_samples(db: Session = Depends(get_db)):
    ordered = select(ShopzaOrderItem.product_id)
    n = db.execute(delete(Product).where(Product.sample, Product.id.not_in(ordered))).rowcount
    hidden = db.execute(update(Product).where(Product.sample).values(is_active=False, sample=False)).rowcount  # in an order: keep, but hide
    db.commit()
    return {"message": f"{n} sample products deleted." + (f" {hidden} are in customer orders, so they are hidden." if hidden else "")}


@router.delete("/products/{product_id}", dependencies=[Depends(require_admin_token)])
def delete_product(product_id: int, db: Session = Depends(get_db)):
    p = db.get(Product, product_id)
    if p is None:
        raise HTTPException(404, "Product not found.")
    if db.scalar(select(ShopzaOrderItem.id).where(ShopzaOrderItem.product_id == product_id).limit(1)):
        raise HTTPException(409, "Customers have ordered this product. Edit it and turn off Active instead.")
    db.delete(p); db.commit()
    return {"message": "Product deleted.", "id": product_id}


# ---------- orders ----------
ORDER_STATUSES = ["awaiting_payment", "placed", "confirmed", "packed", "shipped", "delivered", "cancelled"]


@router.get("/orders", dependencies=[Depends(require_admin_token)])
def list_orders(db: Session = Depends(get_db)):
    return [order_out(o) for o in db.scalars(select(ShopzaOrder).options(joinedload(ShopzaOrder.user), selectinload(ShopzaOrder.items)).order_by(ShopzaOrder.id.desc())).all()]


class OrderUpdateIn(BaseModel):
    status: str | None = None
    payment_status: str | None = None


@router.patch("/orders/{order_id}", dependencies=[Depends(require_admin_token)])
def update_order(order_id: int, body: OrderUpdateIn, db: Session = Depends(get_db)):
    o = db.get(ShopzaOrder, order_id, with_for_update={"of": ShopzaOrder})
    if o is None:
        raise HTTPException(404, "Order not found.")
    if o.wallet_returned and (body.status not in (None, "cancelled") or body.payment_status not in (None, "refunded", o.payment_status)):
        raise HTTPException(409, "The wallet money of this order went back to the customer, so it cannot open again. The customer must place a new order.")
    if o.payment_method == "wallet" and body.payment_status in ("pending", "failed"):
        raise HTTPException(409, "The customer paid from the wallet. To give the money back, cancel the order.")
    if body.status is not None:
        if body.status not in ORDER_STATUSES:
            raise HTTPException(422, f"Status must be one of {ORDER_STATUSES}")
        o.status = body.status
        store.add_event(o, body.status)
    if body.payment_status is not None:
        o.payment_status = body.payment_status
    if "cancelled" == body.status or body.payment_status == "refunded":
        store.return_wallet_money(db, o)
    db.commit(); db.refresh(o)
    return order_out(o)


@router.delete("/orders/{order_id}", dependencies=[Depends(require_admin_token)])
def delete_order(order_id: int, db: Session = Depends(get_db)):
    o = db.get(ShopzaOrder, order_id)
    if o is None:
        raise HTTPException(404, "Order not found.")
    if o.wallet_paid and not o.wallet_returned and o.status != "delivered":
        raise HTTPException(409, "The customer paid from the wallet. Cancel the order first, so the money goes back.")
    db.delete(o); db.commit()
    return {"message": "Order deleted.", "id": order_id}


class StoreIn(BaseModel):
    fee: int = Field(ge=0, le=100_000)
    free_above: int = Field(ge=0, le=10_000_000)  # 0 = never free
    eta: str = Field(min_length=1, max_length=60)
    handling: int = Field(ge=0, le=100_000)
    min_order: int = Field(ge=0, le=10_000_000)
    cod: bool
    cod_limit: int = Field(ge=0, le=10_000_000)  # 0 = no limit
    wallet: bool = True
    packing_weight: float = Field(ge=0, le=50)
    default_weight: float = Field(gt=0, le=50)


@router.get("/store-settings", dependencies=[Depends(require_admin_token)])
def get_store(db: Session = Depends(get_db)):
    return store.settings(db)


@router.put("/store-settings", dependencies=[Depends(require_admin_token)])
def save_store(body: StoreIn, db: Session = Depends(get_db)):
    row = db.get(Setting, "store")
    if row:
        row.value = json.dumps(body.model_dump())
    else:
        db.add(Setting(key="store", value=json.dumps(body.model_dump())))
    db.commit()
    return body


# ---------- offers ----------
class OfferIn(BaseModel):
    code: str = Field(min_length=1, max_length=40)
    title: str = Field(min_length=1, max_length=160)
    description: str = ""
    discount_percent: int = Field(ge=0, le=100)
    valid_from: str = ""
    valid_to: str = ""
    is_active: bool = True
    image_url: str = Field(default="", max_length=3_000_000)


def _offer_data(body: OfferIn, db: Session, skip_id: int = 0) -> dict:
    data = body.model_dump()
    data["code"] = data["code"].strip().upper()
    if not data["code"]:
        raise HTTPException(422, "Enter an offer code.")
    if body.valid_from and body.valid_to and body.valid_to < body.valid_from:
        raise HTTPException(422, "The end date is before the start date.")
    if db.scalar(select(Offer).where(Offer.code == data["code"], Offer.id != skip_id)):
        raise HTTPException(409, "An offer with this code already exists.")
    same = skip_id and db.scalar(select(Offer.code).where(Offer.id == skip_id)) == data["code"]  # hiding an old offer always works
    if not same and db.scalar(select(Coupon).where(Coupon.code == data["code"])):
        raise HTTPException(409, "A coupon already uses this code.")
    return data


@router.get("/offers", dependencies=[Depends(require_admin_token)])
def list_offers(db: Session = Depends(get_db)):
    return [offer_out(o) for o in db.scalars(select(Offer).order_by(Offer.id.desc())).all()]


@router.post("/offers", status_code=201, dependencies=[Depends(require_admin_token)])
def create_offer(body: OfferIn, db: Session = Depends(get_db)):
    o = Offer(**_offer_data(body, db))
    db.add(o); db.commit(); db.refresh(o)
    return offer_out(o)


@router.put("/offers/{offer_id}", dependencies=[Depends(require_admin_token)])
def update_offer(offer_id: int, body: OfferIn, db: Session = Depends(get_db)):
    o = db.get(Offer, offer_id)
    if o is None:
        raise HTTPException(404, "Offer not found.")
    for k, v in _offer_data(body, db, offer_id).items():
        setattr(o, k, v)
    db.commit(); db.refresh(o)
    return offer_out(o)


@router.delete("/offers/{offer_id}", dependencies=[Depends(require_admin_token)])
def delete_offer(offer_id: int, db: Session = Depends(get_db)):
    o = db.get(Offer, offer_id)
    if o is None:
        raise HTTPException(404, "Offer not found.")
    db.delete(o); db.commit()
    return {"message": "Offer deleted.", "id": offer_id}


# ---------- enquiries ----------
@router.get("/enquiries", dependencies=[Depends(require_admin_token)])
def list_enquiries(db: Session = Depends(get_db)):
    return [{"id": e.id, "name": e.name, "email": e.email, "phone": e.phone,
             "subject": e.subject, "message": e.message, "handled": bool(e.handled),
             "created_at": _dt(e.created_at)}
            for e in db.scalars(select(Enquiry).order_by(Enquiry.id.desc())).all()]


class EnquiryUpdateIn(BaseModel):
    handled: bool


@router.patch("/enquiries/{enquiry_id}", dependencies=[Depends(require_admin_token)])
def update_enquiry(enquiry_id: int, body: EnquiryUpdateIn, db: Session = Depends(get_db)):
    e = db.get(Enquiry, enquiry_id)
    if e is None:
        raise HTTPException(404, "Enquiry not found.")
    e.handled = body.handled
    db.commit()
    return {"id": e.id, "handled": bool(e.handled)}


@router.delete("/enquiries/{enquiry_id}", dependencies=[Depends(require_admin_token)])
def delete_enquiry(enquiry_id: int, db: Session = Depends(get_db)):
    e = db.get(Enquiry, enquiry_id)
    if e is None:
        raise HTTPException(404, "Enquiry not found.")
    db.delete(e); db.commit()
    return {"message": "Enquiry deleted.", "id": enquiry_id}


# ---------- vendor applications ----------
@router.get("/vendor-applications", dependencies=[Depends(require_admin_token)])
def list_vendors(db: Session = Depends(get_db)):
    return [{"id": v.id, "business_name": v.business_name, "contact_name": v.contact_name,
             "email": v.email, "phone": v.phone, "city": v.city, "message": v.message,
             "status": v.status, "created_at": _dt(v.created_at)}
            for v in db.scalars(select(VendorApplication).order_by(VendorApplication.id.desc())).all()]


class VendorUpdateIn(BaseModel):
    status: str


@router.patch("/vendor-applications/{app_id}", dependencies=[Depends(require_admin_token)])
def update_vendor(app_id: int, body: VendorUpdateIn, db: Session = Depends(get_db)):
    v = db.get(VendorApplication, app_id)
    if v is None:
        raise HTTPException(404, "Application not found.")
    if body.status not in ("pending", "approved", "rejected"):
        raise HTTPException(422, "Status must be pending, approved or rejected.")
    v.status = body.status
    db.commit()
    return {"id": v.id, "status": v.status}


@router.delete("/vendor-applications/{app_id}", dependencies=[Depends(require_admin_token)])
def delete_vendor(app_id: int, db: Session = Depends(get_db)):
    v = db.get(VendorApplication, app_id)
    if v is None:
        raise HTTPException(404, "Application not found.")
    db.delete(v); db.commit()
    return {"message": "Application deleted.", "id": app_id}
