"""Shopza products + orders. Payment is a placeholder (WhatsApp/COD) — Razorpay TODO."""
import base64
import re
import zlib

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Product, ShopzaOrder, ShopzaOrderItem, User
from ..schemas import OrderIn, OrderOut, ProductOut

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


@router.post("/orders", response_model=OrderOut, status_code=201)
def create_order(body: OrderIn, user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    if body.payment_method not in ("whatsapp", "cod"):
        raise HTTPException(422, "payment_method must be 'whatsapp' or 'cod' for now.")
    items, total = [], 0
    for line in body.items:
        product = db.get(Product, line.product_id)
        if product is None or not product.is_active:
            raise HTTPException(404, f"Product {line.product_id} not found.")
        total += product.price * line.quantity  # server-side total, never trust client price
        items.append(ShopzaOrderItem(product_id=product.id, product_name=product.name,
                                     unit_price=product.price, quantity=line.quantity))
    order = ShopzaOrder(user_id=user.id, total=total, status="placed",
                        payment_status="pending", payment_method=body.payment_method,
                        delivery_country=body.delivery_country, note=body.note, items=items)
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@router.get("/orders", response_model=list[OrderOut])
def my_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(
        select(ShopzaOrder).where(ShopzaOrder.user_id == user.id)
        .order_by(ShopzaOrder.id.desc())
    ).all()
