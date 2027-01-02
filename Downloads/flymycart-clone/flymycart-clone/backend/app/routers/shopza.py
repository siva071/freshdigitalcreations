"""Store: products, cart bill, orders and payment."""
import base64
import json
import re
import zlib

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, selectinload

from .. import razorpay, store, wallet
from ..database import get_db
from ..deps import get_current_user, oauth2_scheme
from ..models import Coupon, Payment, Product, ShopzaOrder, ShopzaOrderItem, User
from ..schemas import OrderIn, OrderOut, PaidIn, ProductOut, SummaryIn
from ..security import decode_access_token

router = APIRouter(prefix="/api/shopza", tags=["shopza"])


# An uploaded picture is saved as text inside the product. Lists send a short link in its place, so they stay small.
IS_UPLOAD = Product.image.like("data:%")
COLUMNS = [c for c in Product.__table__.columns if c.name != "image"]
LISTED = (*COLUMNS, case((IS_UPLOAD, ""), else_=Product.image).label("image"),
          case((IS_UPLOAD, func.length(Product.image)), else_=0).label("size"),
          case((IS_UPLOAD, func.substr(Product.image, func.length(Product.image) - 39, 40)), else_="").label("end"))


def product_rows(db: Session, *where, order=Product.id) -> list[dict]:
    out = []
    for r in db.execute(select(*LISTED).where(*where).order_by(order)):
        d = dict(r._mapping)
        size, end = d.pop("size"), d.pop("end")
        if size:  # the number changes with the picture, so browsers can keep each one
            d["image"] = f"/api/shopza/products/{d['id']}/image?v={size}-{zlib.crc32(end.encode()):x}"
        out.append(d)
    return out


@router.get("/products", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return [{**p, "left": p["stock"] if 0 < (p["stock"] or 0) <= 5 else None} for p in product_rows(db, Product.is_active)]


@router.get("/products/{product_id}/image")
def product_image(product_id: int, db: Session = Depends(get_db)):
    found = re.match(r"data:(image/(?:png|jpe?g|webp|gif));base64,(.+)", db.scalar(select(Product.image).where(Product.id == product_id)) or "", re.S | re.I)
    if not found:
        raise HTTPException(404, "This product has no uploaded picture.")
    return Response(base64.b64decode(found[2]), media_type=found[1].lower(),
                    headers={"Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff"})


@router.get("/config")
def config(db: Session = Depends(get_db)):
    s = store.settings(db)
    return {k: s[k] for k in ("fee", "free_above", "eta", "handling", "min_order", "cod", "cod_limit")} | {"online": bool(razorpay.keys(db))}


def _optional_user(token: str | None, db: Session) -> User | None:
    user_id = decode_access_token(token) if token else None
    user = db.get(User, user_id) if user_id else None
    return user if user and user.is_active else None


@router.post("/summary")
def cart_summary(body: SummaryIn, token: str | None = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    """The bill for a cart, before an order exists"""
    user = _optional_user(token, db)
    s = store.summary(db, body.items, body.country, body.coupon, body.option, user)
    w = store.split(db, user, s["total"], body.use_wallet)
    return {**{k: v for k, v in s.items() if k[0] != "_"}, **w, "methods": store.methods(db, body.country, w["to_pay"], bool(razorpay.keys(db)), w["wallet_used"])}


def _pay_info(db: Session, o: ShopzaOrder, user: User) -> dict:
    key_id, _, name = razorpay.keys(db)
    return {"key": key_id, "order_id": o.gateway_order, "amount": (o.total - o.wallet_paid) * 100, "currency": "INR", "name": name,
            "prefill": {"name": user.name, "email": user.email, "contact": json.loads(o.address)["phone"] if o.address else user.phone}}


def _out(o: ShopzaOrder, pay: dict | None = None) -> OrderOut:
    out = OrderOut.model_validate(o)
    out.pay = pay
    return out


@router.post("/orders", response_model=OrderOut, status_code=201)
def create_order(body: OrderIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.address is None:
        return _out(_old_order(body, user, db))
    a = body.address
    if body.use_wallet:
        wallet.lock(db, user.id)
    s = store.summary(db, body.items, a.country, body.coupon, body.option, user, lock=True)
    if s["coupon_error"] or s["delivery_error"]:
        raise HTTPException(409, s["coupon_error"] or s["delivery_error"])
    if s["min_order"]:
        raise HTTPException(409, f"The smallest order is ₹{s['min_order']}. Add more products.")
    if body.option and body.option != s["option"]:
        raise HTTPException(409, "This delivery option is no longer offered. Choose another one.")
    if body.total is not None and body.total != s["total"]:
        raise HTTPException(409, f"A price changed. The new total is ₹{s['total']:,}. Look at the bill and order again.")
    w = store.split(db, user, s["total"], body.use_wallet)
    if body.wallet_used is not None and body.wallet_used != w["wallet_used"]:
        raise HTTPException(409, f"Your wallet balance changed. It now pays ₹{w['wallet_used']:,}. Look at the bill and order again.")
    if body.payment_method not in store.methods(db, a.country, w["to_pay"], bool(razorpay.keys(db)), w["wallet_used"]):
        raise HTTPException(409, "This way to pay is not available for this order. Choose another one.")
    online, ship = body.payment_method == "online", s["_chosen"]
    o = ShopzaOrder(user_id=user.id, total=s["total"], goods=s["goods"], discount=s["discount"], coupon_code=s["coupon"], shipping=s["shipping"],
                    shipping_method=f"{ship['name']}, {ship['transit']}"[:160], handling=s["handling"], address=json.dumps(a.model_dump()), delivery_country=a.country,
                    status="awaiting_payment" if online else "placed", payment_status="paid" if body.payment_method == "wallet" else "pending", wallet_paid=w["wallet_used"], payment_method=body.payment_method, note=body.note,
                    items=[ShopzaOrderItem(product_id=p.id, product_name=f"{p.name} ({p.unit})"[:160] if p.unit else p.name, unit_price=p.price, quantity=n) for p, n in s["_lines"]])
    store.add_event(o, o.status)
    if s["coupon"]:
        c = db.scalar(select(Coupon).where(func.upper(Coupon.code) == s["coupon"]))
        c.used_count += 1
    db.add(o)
    db.flush()
    if o.wallet_paid:
        wallet.take(db, user.id, o.wallet_paid, f"SHOP-{o.id}", f"Store order #{o.id}")
    if online:  # when this fails nothing is saved
        o.gateway_order = razorpay.create_order(db, o.id, o.total - o.wallet_paid)
    db.commit()
    db.refresh(o)
    return _out(o, _pay_info(db, o, user) if online else None)


def _old_order(body: OrderIn, user: User, db: Session) -> ShopzaOrder:
    """App versions before the full checkout: the team confirms shipping and payment."""
    if body.payment_method not in ("whatsapp", "cod"):
        raise HTTPException(422, "Enter the delivery address.")
    items, total = [], 0
    for line in body.items:
        product = db.get(Product, line.product_id)
        if product is None or not product.is_active:
            raise HTTPException(404, f"Product {line.product_id} not found.")
        total += product.price * line.quantity  # server-side total, never trust client price
        items.append(ShopzaOrderItem(product_id=product.id, product_name=product.name, unit_price=product.price, quantity=line.quantity))
    order = ShopzaOrder(user_id=user.id, total=total, status="placed", payment_status="pending", payment_method=body.payment_method,
                        delivery_country=body.delivery_country, note=body.note, items=items)
    store.add_event(order, "placed")
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@router.get("/orders", response_model=list[OrderOut])
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(ShopzaOrder).options(selectinload(ShopzaOrder.items)).where(ShopzaOrder.user_id == user.id).order_by(ShopzaOrder.id.desc())).all()


def _mine(order_id: int, user: User, db: Session) -> ShopzaOrder:
    o = db.scalar(select(ShopzaOrder).where(ShopzaOrder.id == order_id, ShopzaOrder.user_id == user.id).with_for_update())
    if o is None:
        raise HTTPException(404, "We cannot find this order in your account.")
    return o


def _paid(db: Session, o: ShopzaOrder, payment_id: str):
    if o.payment_status != "paid":
        o.payment_status, o.payment_ref = "paid", payment_id
        db.add(Payment(awb=f"SHOP-{o.id}", amount=o.total - o.wallet_paid, method="razorpay", reference=payment_id))
        if o.status == "awaiting_payment":
            o.status = "placed"
            store.add_event(o, "placed")
    db.commit()
    db.refresh(o)


@router.get("/orders/{order_id}", response_model=OrderOut)
def my_order(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = _mine(order_id, user, db)
    if o.status == "awaiting_payment" and o.gateway_order:  # the customer may have paid and closed the window too early
        try:
            if ref := razorpay.captured_payment(db, o.gateway_order, o.total - o.wallet_paid):
                _paid(db, o, ref)
        except HTTPException:
            pass
    return o


@router.post("/orders/{order_id}/paid", response_model=OrderOut)
def confirm_payment(order_id: int, body: PaidIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = _mine(order_id, user, db)
    if not o.gateway_order or not razorpay.signature_ok(db, o.gateway_order, body.razorpay_payment_id, body.razorpay_signature):
        raise HTTPException(400, "We could not confirm this payment. If money left your account, contact us with the payment ID.")
    _paid(db, o, body.razorpay_payment_id)
    return o


@router.post("/orders/{order_id}/pay", response_model=OrderOut)
def pay_again(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = _mine(order_id, user, db)
    if o.status != "awaiting_payment" or o.payment_status == "paid":
        raise HTTPException(409, "This order does not need a payment.")
    if not razorpay.keys(db):
        raise HTTPException(409, "Online payment is not available right now. Contact us about this order.")
    return _out(o, _pay_info(db, o, user))


@router.post("/orders/{order_id}/cancel", response_model=OrderOut)
def cancel_order(order_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    o = _mine(order_id, user, db)
    if o.status not in ("awaiting_payment", "placed"):
        raise HTTPException(409, "We are already working on this order, so it cannot be cancelled here. Contact us.")
    o.status = "cancelled"
    store.add_event(o, "cancelled")
    store.return_wallet_money(db, o)
    if o.coupon_code and (c := db.scalar(select(Coupon).where(func.upper(Coupon.code) == o.coupon_code))) and c.used_count:
        c.used_count -= 1
    db.commit()
    db.refresh(o)
    return o
